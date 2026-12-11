/**
 * Data models are generated from proto/gallery.proto (single source of truth).
 * Frontend-only input shapes are declared here (e.g. browser File).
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

/** Input for adding an image by URL. */
export interface ImageInput {
  src: string;
  title?: string;
  description?: string;
  tags?: string[] | string;
}

/** Input for uploading a local file (browser File is not representable in proto). */
export interface UploadInput {
  file: File;
  title?: string;
  tags?: string;
}
