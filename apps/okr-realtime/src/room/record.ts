import type { EncryptedPayload } from "../protocol";

/** Version of the stored room record. Bump with a reader change when it changes. */
export const ROOM_RECORD_VERSION = 1;

export interface RoomRecord {
  recordVersion: number;
  payload: EncryptedPayload;
  revision: number;
  updatedAt: string;
}

/**
 * Reads a stored room record, including records written before
 * `recordVersion` existed. Unknown future versions are ignored instead of
 * being served with the wrong shape.
 */
export function normalizeRoomRecord(value: unknown): RoomRecord | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as {
    recordVersion?: unknown;
    payload?: unknown;
    revision?: unknown;
    updatedAt?: unknown;
  };
  const recordVersion = record.recordVersion === undefined ? 1 : record.recordVersion;
  if (
    typeof recordVersion !== "number" ||
    !Number.isInteger(recordVersion) ||
    recordVersion < 1 ||
    recordVersion > ROOM_RECORD_VERSION
  ) {
    return null;
  }
  const payload = record.payload as { iv?: unknown; data?: unknown } | null;
  if (
    typeof payload !== "object" ||
    payload === null ||
    typeof payload.iv !== "string" ||
    typeof payload.data !== "string"
  ) {
    return null;
  }
  const revision = record.revision;
  if (typeof revision !== "number" || !Number.isFinite(revision) || revision < 0) {
    return null;
  }
  if (typeof record.updatedAt !== "string") return null;
  return {
    recordVersion,
    payload: { iv: payload.iv, data: payload.data },
    revision,
    updatedAt: record.updatedAt,
  };
}

/** Loads and validates the stored room snapshot without overwriting unreadable future records. */
export async function loadRoom(
  storage: DurableObjectStorage,
): Promise<{ status: "ok"; record: RoomRecord | null } | { status: "unreadable" }> {
  const raw = await storage.get<unknown>("room");
  if (raw === undefined) return { status: "ok", record: null };
  const record = normalizeRoomRecord(raw);
  // A record exists but this worker cannot read it. Serving "empty" would let
  // the next update overwrite data written by a newer release.
  return record ? { status: "ok", record } : { status: "unreadable" };
}
