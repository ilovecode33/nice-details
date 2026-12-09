import type { AccentSwitcherLabels, ThemeSwitcherLabels } from "@ilovecode33/ui-types";
import type { Translate } from "./index";

export function themeSwitcherLabels(t: Translate): ThemeSwitcherLabels {
  return {
    group: t("theme.group"),
    system: t("theme.system"),
    light: t("theme.light"),
    dark: t("theme.dark"),
  };
}

export function accentSwitcherLabels(t: Translate): AccentSwitcherLabels {
  return {
    group: t("accent.group"),
    warmth: t("accent.warmth"),
    serenity: t("accent.serenity"),
    growth: t("accent.growth"),
    gentle: t("accent.gentle"),
    vitality: t("accent.vitality"),
    custom: t("accent.custom"),
    builder: {
      title: t("accent.builder.title"),
      existingTitle: t("accent.builder.existingTitle"),
      existingMessage: t("accent.builder.existingMessage"),
      useCurrent: t("accent.builder.useCurrent"),
      regenerate: t("accent.builder.regenerate"),
      hint: t("accent.builder.hint"),
      momentLabel: t("accent.builder.momentLabel"),
      momentDawn: t("accent.builder.momentDawn"),
      momentCoast: t("accent.builder.momentCoast"),
      momentForest: t("accent.builder.momentForest"),
      momentTwilight: t("accent.builder.momentTwilight"),
      momentGolden: t("accent.builder.momentGolden"),
      energyLabel: t("accent.builder.energyLabel"),
      energyCalm: t("accent.builder.energyCalm"),
      energyBalanced: t("accent.builder.energyBalanced"),
      energyVivid: t("accent.builder.energyVivid"),
      toneLabel: t("accent.builder.toneLabel"),
      toneWarm: t("accent.builder.toneWarm"),
      toneNeutral: t("accent.builder.toneNeutral"),
      toneCool: t("accent.builder.toneCool"),
      focusLabel: t("accent.builder.focusLabel"),
      focusDeep: t("accent.builder.focusDeep"),
      focusFresh: t("accent.builder.focusFresh"),
      focusBold: t("accent.builder.focusBold"),
      previewHeading: t("accent.builder.previewHeading"),
      previewLight: t("accent.builder.previewLight"),
      previewDark: t("accent.builder.previewDark"),
      previewSampleButton: t("accent.builder.previewSampleButton"),
      previewSampleBadge: t("accent.builder.previewSampleBadge"),
      generate: t("accent.builder.generate"),
      previous: t("accent.builder.previous"),
      next: t("accent.builder.next"),
      stepsLabel: t("accent.builder.stepsLabel"),
      stepOf: t("accent.builder.stepOf"),
      backToQuestions: t("accent.builder.backToQuestions"),
      confirm: t("accent.builder.confirm"),
      cancel: t("accent.builder.cancel"),
      close: t("accent.builder.close"),
    },
  };
}
