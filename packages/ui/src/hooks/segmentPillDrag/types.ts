import { z } from "zod";

export const SegmentPillSlotSchema = z.object({
  left: z.number(),
  width: z.number(),
  top: z.number().optional(),
  height: z.number().optional(),
});
export type SegmentPillSlot = z.infer<typeof SegmentPillSlotSchema>;

/** Tunable drag-feel constants for compact or wide pill tracks. */
export const SegmentPillFeelSchema = z.object({
  /** px band around a slot centre where the breakaway/magnet curve applies. */
  slotRadius: z.number().optional(),
  /** px the pointer may move before the seated pill starts following. */
  deadZone: z.number().optional(),
  /** px band over which follow ramps from 0 to 1 after the dead zone. */
  breakaway: z.number().optional(),
  /** 0–1 extra weight near a slot centre (1 = none at the radius edge). */
  magnetStrength: z.number().optional(),
});
export type SegmentPillFeel = z.infer<typeof SegmentPillFeelSchema>;

export interface UseSegmentPillDragOptions<T extends string> {
  /** Option values in render order. Keep this reference or at least its length stable. */
  values: readonly T[];
  /** Currently selected value; drives the settled seat. */
  value: T;
  /** Re-measures slot geometry when the track switches between layouts. */
  layoutKey?: unknown;
  /** Called once on release when the pointer's nearest slot differs. */
  onChange: (value: T) => void;
  /** Marks an index as non-draggable/non-selectable. */
  isDisabled?: (index: number) => boolean;
  /** Disables the elastic deform feedback (still allows selection). */
  deform?: boolean;
  /** Who owns the pointer gesture (`internal` or external `FloatingBar`). */
  gestureOwner?: "internal" | "external";
  /** Overrides the drag-feel constants (snap radius, dead zone, breakaway, magnet). */
  feel?: SegmentPillFeel;
}
