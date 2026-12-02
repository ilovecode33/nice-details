import type { RefObject } from "react";
import { AccentSwitcher, Button, Select, ThemeSwitcher, useLocale } from "@ilovecode33/ui";
import { ArrowRight } from "lucide-react";
import { LOCALES, LOCALE_NAMES, type Locale } from "../i18n";

export function HeroSection({
  heroRef,
  onOpenIntro,
  onOpenReference,
}: {
  heroRef: RefObject<HTMLElement | null>;
  onOpenIntro: () => void;
  onOpenReference: (name: string) => void;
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
            }}
          />
        </div>
      </div>
    </section>
  );
}
