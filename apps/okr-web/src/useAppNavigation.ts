import { useEffect, useState } from "react";
import type { SettingsSubpage } from "./components/SettingsView";
import type { useOkrI18n } from "./i18n";
import { parseSyncLink } from "./sync/realtime";

export type AppPage = "dashboard" | "okrs" | "settings";

/** Coordinates active route, Settings subpage, header copy, and incoming ?sync= deep links. */
export function useAppNavigation({
  sharedName,
  locale,
  t,
}: {
  sharedName: string;
  locale: string;
  t: ReturnType<typeof useOkrI18n>["t"];
}) {
  const [page, setPage] = useState<AppPage>("dashboard");
  const [settingsSubpage, setSettingsSubpage] = useState<SettingsSubpage>("home");
  const [syncOpen, setSyncOpen] = useState(false);
  const [syncLink, setSyncLink] = useState("");

  const appTitle = sharedName ? t("app.titleWithName", { name: sharedName }) : t("app.title");

  useEffect(() => {
    document.title = appTitle;
  }, [locale, appTitle]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const room = parseSyncLink(window.location.href);
    if (!room) return;
    setSyncLink(window.location.href);
    setSyncOpen(true);
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }, []);

  const subpageHeader =
    page === "settings" && settingsSubpage !== "home"
      ? {
          privacy: { title: t("privacy.title"), subtitle: t("privacy.subtitle") },
          help: { title: t("help.title"), subtitle: t("help.subtitle") },
          openSource: { title: t("openSource.title"), subtitle: t("openSource.subtitle") },
        }[settingsSubpage]
      : null;

  const pageTitle =
    subpageHeader?.title ??
    (page === "dashboard" ? appTitle : page === "okrs" ? t("nav.okrs") : t("nav.settings"));

  const pageSubtitle =
    subpageHeader?.subtitle ??
    (page === "dashboard"
      ? t("app.subtitle")
      : page === "okrs"
        ? t("okrs.subtitle")
        : t("settings.subtitle"));

  function goToPage(next: AppPage) {
    setPage(next);
    setSettingsSubpage("home");
  }

  return {
    page,
    settingsSubpage,
    setSettingsSubpage,
    goToPage,
    syncOpen,
    setSyncOpen,
    syncLink,
    setSyncLink,
    pageTitle,
    pageSubtitle,
  };
}
