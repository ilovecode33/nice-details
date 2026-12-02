/** The five selectable accent palette names. */
export const ACCENTS = ["warmth", "serenity", "growth", "gentle", "vitality"] as const;
/** Union of the accent names declared in `ACCENTS`. */
export type Accent = (typeof ACCENTS)[number];
/** Accent applied when no override is supplied. */
export const DEFAULT_ACCENT: Accent = "warmth";

/** Accent-derived colors: base, on-color and soft/glow/tint washes. */
export interface Palette {
  accent: string;
  ink: string;
  soft: string;
  glow: string;
  tint: string;
}

/** Light and dark palette values for every accent. */
export const ACCENT_PALETTES: Record<Accent, Record<"light" | "dark", Palette>> = {
  warmth: {
    light: {
      accent: "#b23a0a",
      ink: "#ffffff",
      soft: "rgba(178,58,10,0.12)",
      glow: "rgba(178,58,10,0.4)",
      tint: "rgba(178,58,10,0.08)",
    },
    dark: {
      accent: "#ff9a76",
      ink: "#2a0e04",
      soft: "rgba(255,154,118,0.16)",
      glow: "rgba(255,154,118,0.55)",
      tint: "rgba(255,154,118,0.07)",
    },
  },
  serenity: {
    light: {
      accent: "#1565c0",
      ink: "#ffffff",
      soft: "rgba(21,101,192,0.12)",
      glow: "rgba(21,101,192,0.4)",
      tint: "rgba(21,101,192,0.08)",
    },
    dark: {
      accent: "#7ab8ff",
      ink: "#082744",
      soft: "rgba(122,184,255,0.16)",
      glow: "rgba(122,184,255,0.5)",
      tint: "rgba(122,184,255,0.07)",
    },
  },
  growth: {
    light: {
      accent: "#2e7d32",
      ink: "#ffffff",
      soft: "rgba(46,125,50,0.12)",
      glow: "rgba(46,125,50,0.4)",
      tint: "rgba(46,125,50,0.08)",
    },
    dark: {
      accent: "#8fd694",
      ink: "#0a2a0d",
      soft: "rgba(143,214,148,0.16)",
      glow: "rgba(143,214,148,0.5)",
      tint: "rgba(143,214,148,0.07)",
    },
  },
  gentle: {
    light: {
      accent: "#6a1b9a",
      ink: "#ffffff",
      soft: "rgba(106,27,154,0.12)",
      glow: "rgba(106,27,154,0.4)",
      tint: "rgba(106,27,154,0.08)",
    },
    dark: {
      accent: "#c4a8f0",
      ink: "#1a0e2e",
      soft: "rgba(196,168,240,0.16)",
      glow: "rgba(196,168,240,0.5)",
      tint: "rgba(196,168,240,0.07)",
    },
  },
  vitality: {
    light: {
      accent: "#5a7d00",
      ink: "#ffffff",
      soft: "rgba(90,125,0,0.12)",
      glow: "rgba(90,125,0,0.4)",
      tint: "rgba(90,125,0,0.08)",
    },
    dark: {
      accent: "#d7ff5f",
      ink: "#15190a",
      soft: "rgba(215,255,95,0.14)",
      glow: "rgba(215,255,95,0.55)",
      tint: "rgba(215,255,95,0.07)",
    },
  },
};

/** CSS variable name for each palette key. */
export const PALETTE_VARS: Record<keyof Palette, string> = {
  accent: "--accent",
  ink: "--accent-ink",
  soft: "--accent-soft",
  glow: "--accent-glow",
  tint: "--accent-tint",
};
