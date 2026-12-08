import type { RefObject } from "react";
import { AccentSwitcher, Button, Select, ThemeSwitcher, useLocale } from "@ilovecode33/ui";
import { ArrowRight } from "lucide-react";
import { LOCALES, LOCALE_NAMES, type Locale } from "../i18n";

export function HeroSection({
  heroRef,
  onOpenIntro,
  onOpenReference,
  onOpenRoadmap,
}: {
  heroRef: RefObject<HTMLElement | null>;
  onOpenIntro: () => void;
  onOpenReference: (name: string) => void;
  onOpenRoadmap: () => void;
}) {
  const { locale, setLocale, t } = useLocale();

  return (
    <section className="landing__hero" ref={heroRef} aria-labelledby="hero-title">
      <div className="landing__ambient" aria-hidden="true" />
      <div className="landing__hero-inner">
        <p className="landing__eyebrow">{t("hero.eyebrow")}</p>
        <h1 id="hero-title">{t("hero.title")}</h1>
        <p className="landing__hero-subtitle">{t("hero.subtitle")}</p>
        <p className="landing__lead">{t("hero.lead")}</p>
        <div className="landing__actions" data-ui="row">
          <Button variant="primary" icon={<ArrowRight />} onClick={onOpenIntro}>
            {t("hero.ctaDemo")}
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              document.getElementById("details")?.scrollIntoView({ behavior: "smooth" })
            }
          >
            {t("hero.ctaDetails")}
          </Button>
          <Button variant="plain" onClick={() => onOpenReference("TextInput")}>
            {t("hero.ctaReference")}
          </Button>
          <Button variant="plain" onClick={onOpenRoadmap}>
            {t("hero.ctaRoadmap")}
          </Button>
        </div>
        <div className="landing__preferences">
          <Select
            className="landing__locale"
            aria-label={t("language.label")}
            value={locale}
            onChange={(event) => setLocale(event.target.value as Locale)}
            options={LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value] }))}
          />
          <ThemeSwitcher
            labels={{
              group: t("theme.group"),
              system: t("theme.system"),
              light: t("theme.light"),
              dark: t("theme.dark"),
            }}
          />
          <AccentSwitcher
            labels={{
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
                backToQuestions: t("accent.builder.backToQuestions"),
                confirm: t("accent.builder.confirm"),
                cancel: t("accent.builder.cancel"),
                close: t("accent.builder.close"),
              },
            }}
          />
        </div>
      </div>
    </section>
  );
}
