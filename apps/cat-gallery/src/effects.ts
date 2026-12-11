export type EffectId = "none" | "oil" | "watercolor" | "noir" | "vivid" | "warm";

export interface EffectPreset {
  id: EffectId;
  label: string;
  filter: string;
  texture?: string;
  textureOpacity?: number;
  textureBlend?: string;
  textureSize?: string;
}

const BRUSH_TEXTURE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='b'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.014 0.075' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23b)' opacity='0.75'/%3E%3C/svg%3E\")";

const GRAIN_TEXTURE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='0.65'/%3E%3C/svg%3E\")";

export const EFFECTS: EffectPreset[] = [
  {
    id: "none",
    label: "Original",
    filter: "none",
  },
  {
    id: "oil",
    label: "Oil paint",
    filter: "saturate(1.5) contrast(1.18) brightness(1.03) sepia(0.14)",
    texture: BRUSH_TEXTURE,
    textureOpacity: 0.32,
    textureBlend: "soft-light",
    textureSize: "320px",
  },
  {
    id: "watercolor",
    label: "Watercolor",
    filter: "saturate(1.25) contrast(0.92) brightness(1.06)",
    texture: GRAIN_TEXTURE,
    textureOpacity: 0.18,
    textureBlend: "overlay",
    textureSize: "180px",
  },
  {
    id: "noir",
    label: "Noir",
    filter: "grayscale(1) contrast(1.3) brightness(0.94)",
  },
  {
    id: "vivid",
    label: "Vivid",
    filter: "saturate(1.55) contrast(1.1)",
  },
  {
    id: "warm",
    label: "Warm film",
    filter: "sepia(0.3) saturate(1.2) brightness(1.04) contrast(1.02)",
  },
];

export function isEffectId(value: string | null): value is EffectId {
  return EFFECTS.some((effect) => effect.id === value);
}

/**
 * Writes the selected look onto an element as inherited CSS custom properties,
 * so every image inside its shadow trees picks it up.
 */
export function applyEffect(host: HTMLElement, id: EffectId): void {
  const preset = EFFECTS.find((effect) => effect.id === id) ?? EFFECTS[0];

  host.style.setProperty("--photo-filter", preset.filter);
  host.style.setProperty("--photo-texture", preset.texture ?? "none");
  host.style.setProperty("--photo-texture-opacity", String(preset.textureOpacity ?? 0));
  host.style.setProperty("--photo-texture-blend", preset.textureBlend ?? "normal");
  host.style.setProperty("--photo-texture-size", preset.textureSize ?? "240px");
}
