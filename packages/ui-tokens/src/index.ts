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
export { DERIVED, DERIVED_LIGHT, DERIVED_LIGHT_VARS, DERIVED_VARS } from "./derived";
export { buildCssVariables, buildTokensJson } from "./generators";
export {
  GLASS,
  GLASS_METRICS,
  GLASS_VARS,
  MOTION,
  RADII,
  SAFE_AREA,
  SPACING,
  TOUCH,
  TYPOGRAPHY,
  type Glass,
} from "./scales";
export { SURFACES, SURFACE_VARS, type Surfaces } from "./surfaces";
export { buildSwiftTokens } from "./swift";
