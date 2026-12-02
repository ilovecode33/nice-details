import { z } from "zod";
import { EncryptedPayloadSchema, RealtimePeerSchema } from "@ilovecode33/okr-shared";

const TolerantPeersSchema = z
  .array(z.unknown())
  .catch([])
  .transform((items) =>
    items.flatMap((item) => {
      const parsed = RealtimePeerSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    }),
  );

const ServerMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("welcome"),
    room: z.string().catch(""),
    peers: TolerantPeersSchema,
    revision: z.number().catch(0),
    updatedAt: z.string().nullable().catch(null),
  }),
  z.object({
    type: z.literal("peers"),
    peers: TolerantPeersSchema,
  }),
  z.object({
    type: z.literal("state"),
    payload: EncryptedPayloadSchema,
    revision: z.number().catch(0),
    updatedAt: z.string().catch(""),
  }),
  z.object({
    type: z.literal("ack"),
    revision: z.number().catch(0),
    updatedAt: z.string().catch(""),
  }),
  z.object({ type: z.literal("pong") }),
  z.object({
    type: z.literal("error"),
    message: z.string().catch("Realtime error"),
  }),
]);

export type ServerMessage = z.infer<typeof ServerMessageSchema>;

/** Parses a serialized server WebSocket frame safely without throwing. */
export function parseServerMessage(raw: unknown): ServerMessage | null {
  if (typeof raw !== "string") return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const parsed = ServerMessageSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** Measures the UTF-8 serialized byte length of a JSON payload. */
export function serializedSize(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}
