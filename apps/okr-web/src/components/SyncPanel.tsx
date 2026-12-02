import { Suspense, lazy, useId } from "react";
import { ActivityIndicator, Badge, Button, Sheet, TextArea, TextInput } from "@ilovecode33/ui";
import type { OKRState, RealtimeStatus, StoredSyncRoom } from "@ilovecode33/okr-shared";
import { useOkrI18n } from "../i18n";
import { createRealtimeSession } from "../sync/realtime";
import { useSyncSession } from "../sync/useSyncSession";
import { SYNC_URL } from "../syncConfig";
import styles from "./SyncPanel.module.css";

const QrCode = lazy(() => import("./QrCode").then((module) => ({ default: module.QrCode })));
const QrScanner = lazy(() =>
  import("./QrScanner").then((module) => ({ default: module.QrScanner })),
);

export interface SyncPanelProps {
  open: boolean;
  onClose: () => void;
  onDisconnect?: () => void;
  onStatusChange?: (status: RealtimeStatus | "idle") => void;
  state: OKRState;
  onRemoteState: (state: OKRState) => void;
  initialRoom?: string;
  /** Injected in tests; defaults to the realtime WebSocket client. */
  createRealtime?: typeof createRealtimeSession;
  syncUrl?: string;
  loadStoredRoom?: () => Promise<StoredSyncRoom | null>;
  saveStoredRoom?: (room: StoredSyncRoom) => Promise<void>;
  clearStoredRoom?: () => Promise<void>;
  loadStoredDeviceName?: () => Promise<string | null>;
  saveStoredDeviceName?: (name: string) => Promise<void>;
}

/** Realtime encrypted device-sync modal panel. */
export function SyncPanel({
  open,
  onClose,
  onDisconnect,
  onStatusChange,
  state,
  onRemoteState,
  initialRoom = "",
  createRealtime = createRealtimeSession,
  syncUrl = SYNC_URL,
  loadStoredRoom,
  saveStoredRoom,
  clearStoredRoom,
  loadStoredDeviceName,
  saveStoredDeviceName,
}: SyncPanelProps) {
  const { t, intlLocale } = useOkrI18n();
  const deviceNameId = useId();
  const session = useSyncSession({
    state,
    onRemoteState,
    onStatusChange,
    onDisconnect,
    onClose,
    initialRoom,
    createRealtime,
    syncUrl,
    loadStoredRoom,
    saveStoredRoom,
    clearStoredRoom,
    loadStoredDeviceName,
    saveStoredDeviceName,
    translateError: (key) => t(key),
  });

  const statusText =
    session.status === "connecting"
      ? t("sync.connecting")
      : session.status === "connected"
        ? t("sync.realtimeConnected")
        : session.status === "reconnecting"
          ? t("sync.reconnecting")
          : session.status === "failed"
            ? t("sync.failed")
            : "";
  const isConnected = session.status === "connected";

  return (
    <Sheet open={open} onClose={onClose} title={t("sync.title")} closeLabel={t("common.close")}>
      <div className={styles.panel}>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={deviceNameId}>
            {t("sync.deviceName")}
          </label>
          <div className={styles.row}>
            <TextInput
              id={deviceNameId}
              className={styles.nameInput}
              aria-label={t("sync.deviceName")}
              value={session.nameDraft}
              maxLength={40}
              disabled={isConnected}
              onChange={(event) => session.setNameDraft(event.target.value)}
            />
            <Button
              size="compact"
              variant="secondary"
              onClick={session.applyDeviceName}
              disabled={
                isConnected ||
                session.nameDraft.trim() === "" ||
                session.nameDraft.trim() === session.deviceName
              }
            >
              {t("sync.saveName")}
            </Button>
          </div>
        </div>

        {!session.booted ? (
          <p className={styles.status} role="status">
            {t("sync.loadingRoom")}
          </p>
        ) : !session.started ? (
          <div className={styles.choice}>
            <p className={styles.hint}>{t("sync.chooseHint")}</p>
            <div className={styles.actions}>
              <Button variant="primary" onClick={session.selectHost}>
                {t("sync.host")}
              </Button>
              <Button variant="secondary" onClick={session.selectJoin}>
                {t("sync.join")}
              </Button>
            </div>
          </div>
        ) : (
          <>
            {statusText && (
              <p className={styles.status} role="status">
                {statusText}
              </p>
            )}
            {session.error && (
              <p className={styles.error} role="alert">
                {t("sync.error", { error: session.error })}
              </p>
            )}

            {session.room && (
              <div className={styles.roomMeta}>
                <p className={styles.status}>
                  {t("sync.roomId")}: <code className={styles.roomId}>{session.room}</code>
                </p>
                <p className={styles.status}>
                  {t("sync.dataVersion", { version: session.revision })}
                </p>
                {session.updatedAt && (
                  <p className={styles.status}>
                    {t("sync.lastUpdated", {
                      time: new Date(session.updatedAt).toLocaleTimeString(intlLocale),
                    })}
                  </p>
                )}
              </div>
            )}

            {session.roomUrl && (
              <div className={styles.qr}>
                <Suspense fallback={null}>
                  <QrCode value={session.roomUrl} size={280} label={t("sync.offerQr")} />
                </Suspense>
                <p className={styles.hint}>{t("sync.hostHint")}</p>
                <div className={styles.row}>
                  <Button size="compact" onClick={() => void session.copyLink()}>
                    {t("sync.copy")}
                  </Button>
                  {session.copied && (
                    <span className={styles.status} role="status">
                      {t("sync.copied")}
                    </span>
                  )}
                </div>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>{t("sync.roomLink")}</span>
                  <TextArea
                    className={styles.code}
                    readOnly
                    rows={2}
                    value={session.roomUrl}
                    aria-label={t("sync.roomLink")}
                  />
                </label>
                <p className={styles.hint}>{t("sync.roomLinkHint")}</p>
              </div>
            )}

            {session.mode === "join" && !session.roomUrl && session.status === "idle" && (
              <>
                {session.showScanner ? (
                  <div className={styles.scanner}>
                    <Suspense fallback={<ActivityIndicator label={t("loading")} />}>
                      <QrScanner
                        onScan={(value) => {
                          session.setShowScanner(false);
                          session.joinWith(value);
                        }}
                        labels={{
                          scanning: t("sync.scanHint"),
                          camera: t("sync.camera"),
                          unavailable: t("sync.cameraUnavailable"),
                          insecure: t("sync.cameraInsecure"),
                          permission: t("sync.cameraPermission"),
                          error: t("sync.cameraError"),
                          success: t("sync.scanSuccess"),
                        }}
                      />
                    </Suspense>
                    <Button
                      size="compact"
                      variant="secondary"
                      onClick={() => session.setShowScanner(false)}
                    >
                      {t("sync.stopScan")}
                    </Button>
                  </div>
                ) : (
                  <Button variant="secondary" onClick={() => session.setShowScanner(true)}>
                    {t("sync.scan")}
                  </Button>
                )}

                <label className={styles.field}>
                  <span className={styles.fieldLabel}>{t("sync.roomLink")}</span>
                  <TextArea
                    className={styles.code}
                    rows={2}
                    value={session.joinInput}
                    onChange={(event) => session.setJoinInput(event.target.value)}
                    placeholder={t("sync.joinPlaceholder")}
                  />
                </label>
                <Button
                  variant="primary"
                  onClick={() => session.joinWith(session.joinInput)}
                  disabled={session.joinInput.trim() === ""}
                >
                  {t("sync.connect")}
                </Button>
                <Button variant="plain" size="compact" onClick={session.backToChoice}>
                  {t("sync.back")}
                </Button>
              </>
            )}

            {session.roomUrl && (
              <div className={styles.row}>
                {isConnected && <Badge tone="success">{t("sync.realtimeBadge")}</Badge>}
                <Button variant="plain" size="compact" onClick={session.disconnect}>
                  {t("sync.disconnect")}
                </Button>
              </div>
            )}

            {session.peers.length > 0 && (
              <div>
                <p className={styles.section}>{t("sync.connectedDevices")}</p>
                <ul className={styles.peers}>
                  {session.peers.map((peer) => (
                    <li className={styles.peer} key={peer.id}>
                      <span className={styles.peerLabel}>{peer.device}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}
