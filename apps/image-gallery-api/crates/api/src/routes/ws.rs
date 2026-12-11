use axum::{
    extract::{
        ws::{Message, WebSocket},
        Query, State, WebSocketUpgrade,
    },
    response::IntoResponse,
};
use futures_util::{SinkExt, StreamExt};
use gallery_shared::db::{self, DbPool};
use gallery_shared::{PersistedRoomState, RoomState, ShowerStatus, WallParams};
use serde::Deserialize;
use std::sync::Arc;
use tokio::sync::{RwLock, broadcast};
use crate::AppState;

#[derive(Clone)]
pub struct Room {
    pub state: Arc<RwLock<RoomState>>,
    pub shower_status: Arc<RwLock<Option<ShowerStatus>>>,
    /// Broadcasts the full room state to EVERY connection (including showers)
    /// whenever a controller changes params / seed / playing.
    pub state_tx: broadcast::Sender<RoomState>,
    /// Volume-mounted DB, used to persist the operator's configuration so it
    /// survives container / process restarts.
    db: DbPool,
}

impl Room {
    /// Build the room from the persisted config, or defaults on first run.
    /// Only operator settings are restored — connection counts are transient.
    pub fn new(db: DbPool, saved: Option<PersistedRoomState>) -> Self {
        let (state_tx, _) = broadcast::channel(64);
        let params = saved.as_ref().map(|s| s.params.clone())
            .unwrap_or_else(gallery_shared::default_wall_params);
        let seed = saved.as_ref().map(|s| s.seed).unwrap_or(0);
        let playing = saved.as_ref().map(|s| s.playing).unwrap_or(true);
        let speed = saved.as_ref().map(|s| s.speed).unwrap_or(1.0);
        Self {
            state: Arc::new(RwLock::new(RoomState {
                params: Some(params), seed, playing, speed,
                showers: 0, controllers: 0,
                updated_at: chrono::Utc::now().to_rfc3339(),
            })),
            shower_status: Arc::new(RwLock::new(None)),
            state_tx,
            db,
        }
    }

    /// Persist operator-controlled settings so a restart keeps the config.
    async fn persist(&self) {
        let st = self.state.read().await;
        let saved = PersistedRoomState {
            params: st.params.clone().unwrap_or_else(gallery_shared::default_wall_params),
            seed: st.seed,
            playing: st.playing,
            speed: st.speed,
        };
        drop(st);
        if let Err(e) = db::save_room_state(&self.db, &saved).await {
            tracing::warn!("failed to persist room state: {}", e);
        }
    }
}

#[derive(Deserialize)]
pub struct WsQuery { pub role: Option<String> }

pub async fn ws_handler(
    ws: WebSocketUpgrade,
    Query(q): Query<WsQuery>,
    State(s): State<AppState>,
) -> impl IntoResponse {
    let role = if q.role.as_deref() == Some("controller") { "controller" } else { "shower" };
    ws.on_upgrade(move |socket| handle_socket(socket, role.to_string(), s))
}

async fn handle_socket(socket: WebSocket, role: String, s: AppState) {
    let room = s.room.clone();
    let (mut sender, mut receiver) = socket.split();

    {
        let state = room.state.read().await;
        let _ = send_json(&mut sender, "state", &*state).await;
        if role == "controller" {
            if let Some(status) = room.shower_status.read().await.as_ref() {
                let _ = send_json(&mut sender, "status", status).await;
            }
        }
    }

    // Subscribe to all broadcast streams (no per-socket channels).
    let mut events = s.tx.subscribe();
    let mut statuses = s.status_tx.subscribe();
    let mut changes = s.changed_tx.subscribe();
    let mut states = room.state_tx.subscribe();

    loop {
        tokio::select! {
            Some(msg) = receiver.next() => {
                match msg {
                    Ok(Message::Text(text)) => {
                        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&text) {
                            match v.get("type").and_then(|x| x.as_str()).unwrap_or("") {
                                "hello" => {
                                    let r = v.get("role").and_then(|x| x.as_str()).unwrap_or("shower");
                                    let mut st = room.state.write().await;
                                    if r == "controller" { st.controllers += 1 } else { st.showers += 1 }
                                    st.updated_at = chrono::Utc::now().to_rfc3339();
                                    let snapshot = st.clone();
                                    drop(st);
                                    let _ = room.state_tx.send(snapshot);
                                }
                                "control" if role == "controller" => {
                                    if let Some(p) = v.get("payload") {
                                        let mut st = room.state.write().await;
                                        if let Some(params) = p.get("params") {
                                            if let Ok(parsed) = serde_json::from_value::<WallParams>(params.clone()) { st.params = Some(parsed); }
                                        }
                                        if let Some(seed) = p.get("seed").and_then(|x| x.as_u64()) { st.seed = seed; }
                                        if let Some(playing) = p.get("playing").and_then(|x| x.as_bool()) { st.playing = playing; }
                                        if let Some(speed) = p.get("speed").and_then(|x| x.as_f64()) {
                                            st.speed = speed.clamp(0.25, 4.0);
                                        }
                                        st.updated_at = chrono::Utc::now().to_rfc3339();
                                        let snapshot = st.clone();
                                        drop(st);
                                        // Broadcast to ALL connections, including showers —
                                        // this is what makes the display react to the console.
                                        let _ = room.state_tx.send(snapshot);
                                        // Persist so a new deployment / container restart
                                        // keeps the operator's configuration.
                                        room.persist().await;
                                    }
                                }
                                "status" if role == "shower" => {
                                    if let Some(p) = v.get("payload") {
                                        if let Ok(status) = serde_json::from_value::<ShowerStatus>(p.clone()) {
                                            *room.shower_status.write().await = Some(status.clone());
                                            let _ = s.status_tx.send(status);
                                        }
                                    }
                                }
                                _ => {}
                            }
                        }
                    }
                    Ok(Message::Close(_)) | Err(_) => break,
                    _ => {}
                }
            }
            Ok(st) = states.recv() => {
                // Every connection (showers included) receives state changes.
                let _ = send_json(&mut sender, "state", &st).await;
            }
            Ok(evt) = events.recv() => {
                if role == "controller" { let _ = send_json(&mut sender, "image-ready", &evt).await; }
            }
            Ok(status) = statuses.recv() => {
                if role == "controller" { let _ = send_json(&mut sender, "status", &status).await; }
            }
            Ok(_) = changes.recv() => {
                let msg = serde_json::json!({ "type": "images-changed", "payload": { "reason": "update" } });
                let _ = sender.send(Message::Text(msg.to_string().into())).await;
            }
        }
    }

    let mut state = room.state.write().await;
    if role == "controller" { state.controllers = state.controllers.saturating_sub(1) } else { state.showers = state.showers.saturating_sub(1) }
}

async fn send_json<S: futures_util::Sink<Message> + Unpin>(
    sender: &mut S, kind: &str, payload: &impl serde::Serialize,
) {
    let msg = serde_json::json!({ "type": kind, "payload": payload });
    let _ = sender.send(Message::Text(msg.to_string().into())).await;
}
