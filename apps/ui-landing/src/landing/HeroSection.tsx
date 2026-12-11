import type { RefObject } from "react";
import { AccentSwitcher, Button, Select, ThemeSwitcher, useLocale } from "@ilovecode33/ui";
import { ArrowRight } from "lucide-react";
import {
  accentSwitcherLabels,
  LOCALES,
  LOCALE_NAMES,
  themeSwitcherLabels,
  type Locale,
  type Translate,
} from "../i18n";
import { HeroCanvas } from "./HeroCanvas";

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
      <HeroCanvas />
      <div className="landing__hero-veil" aria-hidden="true" />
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
          <ThemeSwitcher labels={themeSwitcherLabels(t as Translate)} />
          <AccentSwitcher labels={accentSwitcherLabels(t as Translate)} />
        </div>
      </div>
    </section>
  );
}
