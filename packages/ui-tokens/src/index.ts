/**
 * Design tokens as framework-neutral data.
 *
 * This module is the single source of truth for values that are currently
 * mirrored in `packages/ui/src/styles.css`. Dev-time generators turn it into
 * CSS custom properties, JSON, and Swift constants so a native renderer can
 * use the same design decisions. No runtime dependency, no DOM access.
 */

export {
  ACCENTS,
  ACCENT_PALETTES,
  DEFAULT_ACCENT,
  PALETTE_VARS,
  type Accent,
  type Palette,
} from "./accents";
export {
  CUSTOM_ACCENT,
  CUSTOM_ACCENT_VERSION,
  buildCustomAccentPalette,
  contrastRatio,
  relativeLuminance,
  type AccentChoice,
} from "./customAccent";
export {
  ACCENT_ENERGIES,
  ACCENT_FOCUSES,
  ACCENT_MOMENTS,
  ACCENT_TONES,
  DEFAULT_PERSONALIZED_ACCENT_ANSWERS,
  generatePersonalizedAccent,
  type AccentEnergy,
  type AccentFocus,
  type AccentMoment,
  type AccentTone,
  type CustomAccentConfig,
  type GeneratedPersonalizedAccent,
  type PersonalizedAccentAnswers,
} from "./personalizedAccent";
export { DERIVED, DERIVED_LIGHT, DERIVED_LIGHT_VARS, DERIVED_VARS } from "./derived";
export { buildCssVariables, buildTokensJson } from "./generators";
export {
  DEFAULT_RADIUS_PRESET,
  GLASS,
  GLASS_METRICS,
  GLASS_VARS,
  MOTION,
  RADII,
  RADIUS_PRESETS,
  RADIUS_SCALES,
  SAFE_AREA,
  SPACING,
  TOUCH,
  TYPOGRAPHY,
  type Glass,
  type RadiusPreset,
} from "./scales";
export { SURFACES, SURFACE_VARS, type Surfaces } from "./surfaces";
export { buildSwiftTokens } from "./swift";
