import { useState } from "react";
import { useGallery } from "../context/GalleryContext";
import { isHeic, prepareUpload } from "./prepareUpload";

export type UploadPhase = "converting" | "uploading" | "sent";

/**
 * Shared upload pipeline used by both /upload (phone) and /control/photos
 * (desktop). Each page keeps its own progress UI; this hook owns the one
 * piece of logic that must stay identical everywhere: HEIC/HEIF conversion
 * followed by the non-blocking addUpload call.
 */
export function useUploader() {
  const { addUpload } = useGallery();
  const [uploading, setUploading] = useState(false);

  const send = async (
    file: File,
    tags?: string,
    onPhase?: (phase: UploadPhase, note?: string) => void,
  ): Promise<void> => {
    onPhase?.("converting", isHeic(file) ? "HEIC → JPEG" : undefined);
    const prepared = await prepareUpload(file);
    onPhase?.("uploading");
    await addUpload(prepared, tags);
    onPhase?.("sent");
  };

  return { send, uploading, setUploading };
}
