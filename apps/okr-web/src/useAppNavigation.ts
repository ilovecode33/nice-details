import { useEffect, useRef, useState } from "react";
import type { SettingsSubpage } from "./components/SettingsView";
import type { useOkrI18n } from "./i18n";
import { parseSyncLink } from "./sync/realtime";

export type AppPage = "dashboard" | "okrs" | "journal" | "settings";

/** Coordinates active route, subpages, header copy, and incoming ?sync= deep links. */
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
  const [journalEditingId, setJournalEditingId] = useState<string | "new" | null>(null);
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
      : page === "journal" && journalEditingId !== null
        ? {
            title:
              journalEditingId === "new"
                ? t("journal.editor.newTitle")
                : t("journal.editor.editTitle"),
            subtitle: t("journal.editor.subtitle"),
          }
        : null;

  const pageTitle =
    subpageHeader?.title ??
    (page === "dashboard"
      ? appTitle
      : page === "okrs"
        ? t("nav.okrs")
        : page === "journal"
          ? t("nav.journal")
          : t("nav.settings"));

  const pageSubtitle =
    subpageHeader?.subtitle ??
    (page === "dashboard"
      ? t("app.subtitle")
      : page === "okrs"
        ? t("okrs.subtitle")
        : page === "journal"
          ? t("journal.subtitle")
          : t("settings.subtitle"));

  const routeKey =
    page === "settings"
      ? `settings:${settingsSubpage}`
      : page === "journal"
        ? `journal:${journalEditingId ?? "list"}`
        : page;

  const prevRouteRef = useRef(routeKey);
  const [hasNavigated, setHasNavigated] = useState(false);

  useEffect(() => {
    if (prevRouteRef.current === routeKey) return;
    prevRouteRef.current = routeKey;
    if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo(0, 0);
    }
  }, [routeKey]);

  function goToPage(next: AppPage) {
    if (next !== page || settingsSubpage !== "home" || journalEditingId !== null) {
      setHasNavigated(true);
    }
    setPage(next);
    setSettingsSubpage("home");
    setJournalEditingId(null);
  }

  function changeSettingsSubpage(next: SettingsSubpage) {
    if (next !== settingsSubpage) setHasNavigated(true);
    setSettingsSubpage(next);
  }

  function changeJournalEditingId(next: string | "new" | null) {
    if (next !== journalEditingId) setHasNavigated(true);
    setJournalEditingId(next);
  }

  return {
    page,
    routeKey,
    hasNavigated,
    settingsSubpage,
    setSettingsSubpage: changeSettingsSubpage,
    journalEditingId,
    setJournalEditingId: changeJournalEditingId,
    goToPage,
    syncOpen,
    setSyncOpen,
    syncLink,
    setSyncLink,
    pageTitle,
    pageSubtitle,
  };
}
