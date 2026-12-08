import { useMemo, useState } from "react";
import type { AccentSwitcherLabels } from "@ilovecode33/ui-types";
import {
  ACCENTS,
  ACCENT_PALETTES,
  CUSTOM_ACCENT,
  buildCustomAccentPalette,
  type AccentChoice,
} from "@ilovecode33/ui-tokens";
import { Sparkles } from "lucide-react";
import { Select } from "./Select";
import { PersonalizedAccentSheet } from "./PersonalizedAccentSheet";
import { useAccent } from "../hooks/useAccent";
import { useTheme } from "../hooks/useTheme";

const DEFAULT_ACCENT_LABELS = {
  group: "Accent color",
  warmth: "Warmth",
  serenity: "Serenity",
  growth: "Growth",
  gentle: "Gentle",
  vitality: "Vitality",
  custom: "Personalized",
};

/**
 * Renders a Select for choosing an accent by meaning or building a personalized palette,
 * bound to AccentProvider state. Each preset shows a swatch from the currently resolved theme,
 * and choosing Personalized opens the guided palette builder modal.
 * All visible labels come from `labels`, with English defaults.
 */
export function AccentSwitcher({ labels }: { labels?: AccentSwitcherLabels }) {
  const { accent, setAccent, customAccent, setCustomAccent } = useAccent();
  const { resolved } = useTheme();
  const [builderOpen, setBuilderOpen] = useState(false);

  const l = { ...DEFAULT_ACCENT_LABELS, ...labels };

  const customPalette = useMemo(
    () =>
      customAccent ? buildCustomAccentPalette(customAccent.hue, customAccent.saturation) : null,
    [customAccent],
  );

  const options = [
    ...ACCENTS.map((a) => ({
      value: a as AccentChoice,
      label: l[a],
      leading: (
        <span data-ui="color-swatch" style={{ background: ACCENT_PALETTES[a][resolved].accent }} />
      ),
    })),
    {
      value: CUSTOM_ACCENT as AccentChoice,
      label: l.custom,
      leading: customPalette ? (
        <span data-ui="color-swatch" style={{ background: customPalette[resolved].accent }} />
      ) : (
        <Sparkles size={14} aria-hidden="true" />
      ),
    },
  ];

  return (
    <div data-ui="inline-select" title={l.group}>
      <Select<AccentChoice>
        aria-label={l.group}
        value={accent}
        onChange={(event) => {
          const next = event.target.value;
          if (next === CUSTOM_ACCENT) {
            setBuilderOpen(true);
            return;
          }
          setAccent(next);
        }}
        options={options}
      />
      <PersonalizedAccentSheet
        open={builderOpen}
        existingConfig={customAccent}
        resolvedTheme={resolved}
        labels={labels?.builder}
        onUseExisting={() => {
          setAccent(CUSTOM_ACCENT);
          setBuilderOpen(false);
        }}
        onConfirm={(config) => {
          setCustomAccent(config);
          setAccent(CUSTOM_ACCENT);
          setBuilderOpen(false);
        }}
        onClose={() => setBuilderOpen(false)}
      />
    </div>
  );
}
