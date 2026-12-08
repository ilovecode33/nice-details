import { Suspense, lazy, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Button,
  Card,
  Deformable,
  DockNavigation,
  EmptyState,
  useThemeChrome,
  useToast,
} from "@ilovecode33/ui";
import type {
  HistoryEntry,
  JournalEntry,
  OKRState,
  Objective,
  RealtimeStatus,
} from "@ilovecode33/okr-shared";
import {
  formatBuildTime,
  runWhenIdle,
  useAppUpdate,
  useInstallPrompt,
} from "@ilovecode33/app-updates";
import {
  AlertTriangle,
  ArrowLeft,
  LayoutDashboard,
  ListChecks,
  NotebookPen,
  Search,
  Settings,
} from "lucide-react";
import { copyActiveOkrsForAi } from "./aiCopy";
import type { AiExportSelection } from "./components/AiExportSheet";
import { AppOverlays, type AppConfirmation, type AppToastAction } from "./components/AppOverlays";
import { DashboardView } from "./components/DashboardView";
import { OkrsView } from "./components/OkrsView";
import { SettingsView } from "./components/SettingsView";
import { SyncStatus } from "./components/SyncStatus";
import { TestEnvBanner } from "./components/TestEnvBanner";
import { WelcomePage } from "./components/WelcomePage";
import { useOkrI18n } from "./i18n";
import { prefetchLazyViews } from "./prefetch";
import type { OkrStorage } from "./storage";
import { useAppNavigation, type AppPage } from "./useAppNavigation";
import { useOkrStore } from "./useOkrStore";
import styles from "./App.module.css";

const JournalView = lazy(() =>
  import("./components/journal/JournalView").then((module) => ({
    default: module.JournalView,
  })),
);
const JournalEditorView = lazy(() =>
  import("./components/journal/JournalEditorView").then((module) => ({
    default: module.JournalEditorView,
  })),
);

export interface AppProps {
  /** Injected in tests; the app normally opens IndexedDB lazily. */
  storage?: OkrStorage;
}

/** Root OKR application shell coordinating navigation, storage, sync, and modals. */
export function App({ storage }: AppProps = {}) {
  const { locale, intlLocale, t } = useOkrI18n();
  useThemeChrome();
  const toast = useToast();
  const store = useOkrStore(storage);
  const nav = useAppNavigation({ sharedName: store.sharedName, locale, t });

  const [editing, setEditing] = useState<Objective | null | undefined>(undefined);
  const [smartImportOpen, setSmartImportOpen] = useState(false);
  const [aiExportOpen, setAiExportOpen] = useState(false);
  const [quarterReviewOpen, setQuarterReviewOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toastAction, setToastAction] = useState<AppToastAction | null>(null);
  const [confirmation, setConfirmation] = useState<AppConfirmation | null>(null);
  const [syncStatus, setSyncStatus] = useState<RealtimeStatus | "idle">("idle");

  const appVersion = import.meta.env.PUBLIC_APP_VERSION ?? "0.0.0";
  const appBuild = import.meta.env.PUBLIC_BUILD_TIME;
  const buildTime = formatBuildTime(appBuild, intlLocale);
  const install = useInstallPrompt();
  const appUpdate = useAppUpdate(appVersion, appBuild, {
    // Vitest leaves `import.meta.env.PROD` false, so tests stay offline.
    enabled: Boolean(import.meta.env.PROD),
  });

  useEffect(() => runWhenIdle(() => prefetchLazyViews(locale)), [locale]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleUpdateKeyResult(objectiveId: string, krId: string, current: number) {
    store.updateKeyResult(objectiveId, krId, current);
    toast.show(t("toast.progressSaved"), "success");
  }

  function handleSaveObjective(next: Objective) {
    store.saveObjective(next);
    setEditing(undefined);
    toast.show(t("toast.objectiveSaved"), "success");
  }

  function handleConfirmSmartImport(nextState: OKRState) {
    const before = store.state;
    if (before) store.recordHistory("smart_import", before);
    store.replaceState(nextState);
    setSmartImportOpen(false);
    setToastAction(
      before
        ? {
            label: t("common.undo"),
            onAction: () => {
              store.replaceState(before);
              setToastAction(null);
              toast.show(t("toast.smartImportUndone"), "success");
            },
          }
        : null,
    );
    toast.show(t("toast.smartImportApplied"), "success");
  }

  function handleApplyQuarterReview(nextState: OKRState) {
    if (store.state) store.recordHistory("quarter_review", store.state);
    store.replaceState(nextState);
    setQuarterReviewOpen(false);
    setToastAction(null);
    toast.show(t("toast.quarterReviewSaved"), "success");
  }

  function handleOpenJournal(entry: JournalEntry) {
    nav.goToPage("journal");
    nav.setJournalEditingId(entry.id);
  }

  function handleSaveManualSnapshot() {
    store.recordHistory("manual");
    setToastAction(null);
    toast.show(t("toast.historySaved"), "success");
  }

  function askToRestoreHistory(entry: HistoryEntry) {
    const time = new Date(entry.createdAt).toLocaleString(intlLocale);
    setConfirmation({
      title: t("confirm.restoreHistory.title"),
      message: t("confirm.restoreHistory.message", { time }),
      confirmLabel: t("common.restore"),
      onConfirm: () => {
        store.restoreHistory(entry);
        setToastAction(null);
        toast.show(t("toast.historyRestored"), "success");
      },
    });
  }

  function handleSaveJournalEntry(next: JournalEntry) {
    store.saveJournalEntry(next);
    nav.setJournalEditingId(null);
    toast.show(t("toast.journalSaved"), "success");
  }

  function handleSaveUserName(rawName: string): string {
    const result = store.saveUserName(rawName);
    if (result.changed) toast.show(t("toast.nameSaved"), "success");
    return result.normalized;
  }

  async function handleExportBackup() {
    const ok = await store.exportBackup(appVersion);
    toast.show(t(ok ? "backup.done" : "backup.failed"), ok ? "success" : "danger");
  }

  async function handleCopyActiveOkrs(selection: AiExportSelection) {
    const result = await copyActiveOkrsForAi(store.objectives, {
      ownerName: store.sharedName,
      locale: intlLocale,
      mode: selection.mode,
      journals: store.journals,
      journalDays: selection.journalDays,
      t,
    });
    setToastAction(null);
    if (result === "copied") {
      setAiExportOpen(false);
      toast.show(t("toast.activeOkrsCopied"), "success");
    } else if (result === "failed") {
      toast.show(t("toast.copyFailed"), "danger");
    }
  }

  function askToDeleteObjective(objective: Objective) {
    setConfirmation({
      title: t("confirm.deleteObjective.title"),
      message: t("confirm.deleteObjective.message", { title: objective.title }),
      confirmLabel: t("common.delete"),
      onConfirm: () => store.removeObjective(objective.id),
    });
  }

  function askToDeleteJournalEntry(entry: JournalEntry) {
    const label = entry.title.trim() || entry.date;
    setConfirmation({
      title: t("confirm.deleteJournal.title"),
      message: t("confirm.deleteJournal.message", { title: label }),
      confirmLabel: t("common.delete"),
      onConfirm: () => {
        store.removeJournalEntry(entry.id);
        if (nav.journalEditingId === entry.id) nav.setJournalEditingId(null);
      },
    });
  }

  function askToReset() {
    setConfirmation({
      title: t("confirm.reset.title"),
      message: t("confirm.reset.message"),
      confirmLabel: t("common.reset"),
      onConfirm: store.resetToSample,
    });
  }

  if (store.showWelcome) {
    return (
      <>
        <WelcomePage onAccept={store.acceptWelcome} />
        <TestEnvBanner buildTime={buildTime} />
      </>
    );
  }

  const showSettingsBack = nav.page === "settings" && nav.settingsSubpage !== "home";
  const showJournalBack = nav.page === "journal" && nav.journalEditingId !== null;
  const showHeaderBack = showSettingsBack || showJournalBack;
  const activeJournalEntry =
    nav.journalEditingId && nav.journalEditingId !== "new"
      ? (store.journals.find((item) => item.id === nav.journalEditingId) ?? null)
      : null;

  return (
    <main className={styles.shell}>
      <header
        className={showHeaderBack ? `${styles.header} ${styles.headerWithBack}` : styles.header}
      >
        {showHeaderBack && (
          <Button
            className={styles.headerBack}
            variant="plain"
            size="compact"
            icon={<ArrowLeft />}
            aria-label={showSettingsBack ? t("settings.back") : t("journal.back")}
            onClick={() => {
              if (showSettingsBack) nav.setSettingsSubpage("home");
              else nav.setJournalEditingId(null);
            }}
          >
            {showSettingsBack ? t("settings.back") : t("journal.back")}
          </Button>
        )}
        <div
          key={nav.routeKey}
          className={
            nav.hasNavigated
              ? `${styles.headerIntro} ${styles.headerIntroEnter}`
              : styles.headerIntro
          }
        >
          <h1>{nav.pageTitle}</h1>
          <p>{nav.pageSubtitle}</p>
        </div>
        {store.state !== null && (
          <Button
            className={styles.headerSearch}
            variant="plain"
            size="compact"
            icon={<Search />}
            aria-label={t("search.openAria")}
            onClick={() => setSearchOpen(true)}
          >
            {t("search.open")}
          </Button>
        )}
      </header>

      {store.state === null ? (
        <Card>
          <div className={styles.status}>
            {store.loadError ? (
              <>
                <EmptyState
                  icon={<AlertTriangle />}
                  title={t("loadError.title")}
                  detail={store.loadError}
                />
                <Button variant="primary" onClick={store.retryLoad}>
                  {t("loadError.retry")}
                </Button>
              </>
            ) : (
              <ActivityIndicator label={t("loading")} />
            )}
          </div>
        </Card>
      ) : (
        <>
          {store.saveError && (
            <p className={styles.storageError} role="alert">
              {t("saveError", { error: store.saveError })}
            </p>
          )}
          <div
            key={nav.routeKey}
            data-route={nav.routeKey}
            className={
              nav.hasNavigated
                ? `${styles.routeStage} ${styles.routeStageEnter}`
                : styles.routeStage
            }
          >
            {nav.page === "dashboard" && (
              <DashboardView
                objectiveCount={store.objectives.length}
                progress={store.progress}
                completedKrs={store.completedKrs}
                focus={store.focus}
                onViewAllOkrs={() => nav.goToPage("okrs")}
                onEditObjective={setEditing}
                onCopyActiveOkrs={() => setAiExportOpen(true)}
                onSmartImport={() => setSmartImportOpen(true)}
              />
            )}
            {nav.page === "okrs" && (
              <OkrsView
                totalObjectives={store.objectives.length}
                visible={store.visible}
                periods={store.periods}
                period={store.period}
                sort={store.sort}
                onChangePeriod={store.setPeriod}
                onChangeSort={store.setSort}
                onNewObjective={() => setEditing(null)}
                onSmartImport={() => setSmartImportOpen(true)}
                onQuarterReview={() => setQuarterReviewOpen(true)}
                journals={store.journals}
                onOpenJournal={handleOpenJournal}
                onEditObjective={setEditing}
                onDeleteObjective={askToDeleteObjective}
                onUpdateKeyResult={handleUpdateKeyResult}
                onResetSample={askToReset}
              />
            )}
            {nav.page === "journal" && (
              <Suspense
                fallback={
                  <div className={styles.routeFallback}>
                    <ActivityIndicator label={t("loading")} />
                  </div>
                }
              >
                {nav.journalEditingId !== null ? (
                  <JournalEditorView
                    key={nav.journalEditingId}
                    entry={activeJournalEntry}
                    objectives={store.objectives}
                    onSave={handleSaveJournalEntry}
                    onDelete={activeJournalEntry ? askToDeleteJournalEntry : undefined}
                  />
                ) : (
                  <JournalView
                    entries={store.journals}
                    objectives={store.objectives}
                    onNewEntry={() => nav.setJournalEditingId("new")}
                    onOpenEntry={(entry) => nav.setJournalEditingId(entry.id)}
                    onDeleteEntry={askToDeleteJournalEntry}
                  />
                )}
              </Suspense>
            )}
            {nav.page === "settings" && (
              <SettingsView
                subpage={nav.settingsSubpage}
                onChangeSubpage={nav.setSettingsSubpage}
                sharedName={store.sharedName}
                onSaveUserName={handleSaveUserName}
                appVersion={appVersion}
                buildTime={buildTime}
                install={install}
                appUpdate={appUpdate}
                onExportBackup={() => void handleExportBackup()}
                history={store.history}
                onSaveSnapshot={handleSaveManualSnapshot}
                onRestoreHistory={askToRestoreHistory}
              />
            )}
          </div>
        </>
      )}

      <div className={styles.bottomBar}>
        <Deformable touchAction="pan-y">
          <SyncStatus status={syncStatus} onOpen={() => nav.setSyncOpen(true)} />
        </Deformable>
        <DockNavigation
          className={styles.dock}
          label={t("nav.label")}
          activeId={nav.page}
          collapsible={false}
          onSelect={(id) => nav.goToPage(id as AppPage)}
          items={[
            {
              id: "dashboard",
              label: <span className="ui-sr-only">{t("nav.dashboard")}</span>,
              icon: (
                <span className={styles.navIcon}>
                  <LayoutDashboard size={18} />
                </span>
              ),
            },
            {
              id: "okrs",
              label: <span className="ui-sr-only">{t("nav.okrs")}</span>,
              icon: (
                <span className={styles.navIcon}>
                  <ListChecks size={18} />
                </span>
              ),
            },
            {
              id: "journal",
              label: <span className="ui-sr-only">{t("nav.journal")}</span>,
              icon: (
                <span className={styles.navIcon}>
                  <NotebookPen size={18} />
                </span>
              ),
            },
            {
              id: "settings",
              label: <span className="ui-sr-only">{t("nav.settings")}</span>,
              icon: (
                <span className={styles.navIcon}>
                  <Settings size={18} />
                </span>
              ),
            },
          ]}
        />
      </div>

      <AppOverlays
        store={store}
        syncOpen={nav.syncOpen}
        syncLink={nav.syncLink}
        onCloseSync={() => nav.setSyncOpen(false)}
        onDisconnectSync={() => {
          nav.setSyncOpen(false);
          nav.setSyncLink("");
        }}
        onSyncStatusChange={setSyncStatus}
        editing={editing}
        onSaveObjective={handleSaveObjective}
        onCloseEditor={() => setEditing(undefined)}
        smartImportOpen={smartImportOpen}
        onConfirmSmartImport={handleConfirmSmartImport}
        onCloseSmartImport={() => setSmartImportOpen(false)}
        aiExportOpen={aiExportOpen}
        onCopyAiPrompt={(selection) => void handleCopyActiveOkrs(selection)}
        onCloseAiExport={() => setAiExportOpen(false)}
        quarterReviewOpen={quarterReviewOpen}
        onApplyQuarterReview={handleApplyQuarterReview}
        onCloseQuarterReview={() => setQuarterReviewOpen(false)}
        searchOpen={searchOpen}
        onSearchSelectObjective={(objective) => setEditing(objective)}
        onSearchSelectJournal={handleOpenJournal}
        onCloseSearch={() => setSearchOpen(false)}
        toast={toast}
        toastAction={toastAction}
        onToastExited={() => setToastAction(null)}
        confirmation={confirmation}
        onCloseConfirmation={() => setConfirmation(null)}
      />
      <TestEnvBanner buildTime={buildTime} />
    </main>
  );
}
