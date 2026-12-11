/**
 * Shared gallery types are generated from proto/gallery.proto (single source
 * of truth for frontend + backend). This file re-exports them plus the
 * frontend-only additions (defaults, WebSocket message envelope).
 */
export type {
  GalleryImage,
  GalleryConfig,
  JobInfo,
  JobList,
  ImageReadyEvent,
  RoomState,
  ShowerStatus,
  WallParams,
} from "./gallery";

/** Default wall parameters now live with the generator in the shared library. */
export { DEFAULT_WALL_PARAMS } from "@ilovecode33/photo-wall";

/** Messages exchanged over the WebSocket (frontend-only envelope). */
export type WsMessage =
  | { type: "hello"; role: "shower" | "controller" }
  | { type: "control"; payload: Partial<import("./gallery").RoomState> }
  | { type: "status"; payload: import("./gallery").ShowerStatus }
  | { type: "state"; payload: import("./gallery").RoomState }
  | { type: "images-changed"; payload?: { reason: "add" | "delete" | "update" } }
  | {
      type: "image-ready";
      payload: import("./gallery").ImageReadyEvent;
    };
