import type { ReactNode } from "react";
import type { PhotoItem } from "@ilovecode33/ui-types";
import type { TranslationKey } from "../i18n";

export type Tone = "warm" | "ocean" | "forest" | "violet" | "citrus";
export type LibraryTab = "albums" | "shared" | "archive";
export type AlbumId = "travel" | "family" | "street";
export type Translate = (key: TranslationKey) => string;

export const TONES: Array<{ value: Tone; color: string; key: TranslationKey }> = [
  { value: "warm", color: "#b23a0a", key: "tone.warm" },
  { value: "ocean", color: "#1565c0", key: "tone.ocean" },
  { value: "forest", color: "#2e7d32", key: "tone.forest" },
  { value: "violet", color: "#6a1b9a", key: "tone.violet" },
  { value: "citrus", color: "#8a9a00", key: "tone.citrus" },
];

export const ALBUM_IDS = ["travel", "family", "street"] as const;

export const PHOTOS: Array<{
  id: string;
  emoji: string;
  color: string;
  key: TranslationKey;
}> = [
  {
    id: "p1",
    emoji: "⛰",
    color: "linear-gradient(135deg,#b23a0a,#ff9a76)",
    key: "photo.mountains",
  },
  { id: "p2", emoji: "≈", color: "linear-gradient(135deg,#1565c0,#7ab8ff)", key: "photo.ocean" },
  { id: "p3", emoji: "♣", color: "linear-gradient(135deg,#2e7d32,#8fd694)", key: "photo.forest" },
  { id: "p4", emoji: "▦", color: "linear-gradient(135deg,#6a1b9a,#c4a8f0)", key: "photo.city" },
  { id: "p5", emoji: "◒", color: "linear-gradient(135deg,#8a9a00,#d7ff5f)", key: "photo.desert" },
  { id: "p6", emoji: "✧", color: "linear-gradient(135deg,#1b3a6b,#5a7d00)", key: "photo.night" },
];

export function buildPhotoItems(t: Translate): PhotoItem[] {
  return PHOTOS.map((photo) => ({
    id: photo.id,
    alt: t(photo.key),
    emoji: photo.emoji,
    style: { background: photo.color },
  }));
}

export function Section({
  id,
  title,
  subtitle,
  children,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="landing__section">
      <h2>{title}</h2>
      {subtitle && <p className="landing__subtitle">{subtitle}</p>}
      {children}
    </section>
  );
}
