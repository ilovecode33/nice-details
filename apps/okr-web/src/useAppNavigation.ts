import { useEffect, useRef, useState } from "react";
import type { BreadcrumbItem } from "@ilovecode33/ui-types";
import type { SettingsSubpage } from "./components/SettingsView";
import type { useOkrI18n } from "./i18n";
import { parseSyncLink } from "./sync/realtime";

export type AppPage = "dashboard" | "okrs" | "journal" | "settings";

/** Coordinates active route, subpages, contextual back targets, breadcrumbs, and ?sync= deep links. */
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
  const [returnPage, setReturnPage] = useState<AppPage | null>(null);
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

  function pageLabel(target: AppPage): string {
    if (target === "dashboard") return t("nav.dashboard");
    if (target === "okrs") return t("nav.okrs");
    if (target === "journal") return t("nav.journal");
    return t("nav.settings");
  }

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
    setReturnPage(null);
  }

  function changeSettingsSubpage(next: SettingsSubpage) {
    if (next !== settingsSubpage) setHasNavigated(true);
    setSettingsSubpage(next);
  }

  function changeJournalEditingId(next: string | "new" | null) {
    if (next !== journalEditingId) setHasNavigated(true);
    if (next === null) setReturnPage(null);
    setJournalEditingId(next);
  }

  function openJournalEntry(entryId: string | "new") {
    const origin = page !== "journal" ? page : null;
    setHasNavigated(true);
    setReturnPage(origin);
    setPage("journal");
    setSettingsSubpage("home");
    setJournalEditingId(entryId);
  }

  const canGoBack =
    (page === "settings" && settingsSubpage !== "home") ||
    (page === "journal" && journalEditingId !== null);

  function goBack() {
    if (page === "settings" && settingsSubpage !== "home") {
      changeSettingsSubpage("home");
      return;
    }
    if (page === "journal" && journalEditingId !== null) {
      if (returnPage) {
        goToPage(returnPage);
      } else {
        changeJournalEditingId(null);
      }
    }
  }

  const backLabel =
    page === "settings" && settingsSubpage !== "home" ? t("settings.back") : t("journal.back");

  const breadcrumbs: BreadcrumbItem[] =
    page === "settings" && settingsSubpage !== "home" && subpageHeader
      ? [
          {
            id: "settings",
            label: t("nav.settings"),
            onClick: () => changeSettingsSubpage("home"),
          },
          { id: settingsSubpage, label: subpageHeader.title },
        ]
      : page === "journal" && journalEditingId !== null && subpageHeader
        ? [
            ...(returnPage
              ? [
                  {
                    id: `origin-${returnPage}`,
                    label: pageLabel(returnPage),
                    onClick: () => goToPage(returnPage),
                  },
                ]
              : []),
            {
              id: "journal",
              label: t("nav.journal"),
              onClick: () => changeJournalEditingId(null),
            },
            { id: `entry-${journalEditingId}`, label: subpageHeader.title },
          ]
        : [];

  return {
    page,
    routeKey,
    hasNavigated,
    settingsSubpage,
    setSettingsSubpage: changeSettingsSubpage,
    journalEditingId,
    setJournalEditingId: changeJournalEditingId,
    openJournalEntry,
    goToPage,
    canGoBack,
    goBack,
    backLabel,
    breadcrumbs,
    syncOpen,
    setSyncOpen,
    syncLink,
    setSyncLink,
    pageTitle,
    pageSubtitle,
  };
}
