import { Suspense, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Breadcrumb,
  Button,
  Card,
  Deformable,
  DockNavigation,
  EmptyState,
  useThemeChrome,
  useToast,
} from "@ilovecode33/ui";
import type { Objective, RealtimeStatus } from "@ilovecode33/okr-shared";
import {
  formatBuildTime,
  useAppUpdate,
  useIdlePreload,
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
import { AppOverlays, type AppConfirmation, type AppToastAction } from "./components/AppOverlays";
import { DashboardView } from "./components/DashboardView";
import { OkrsView } from "./components/OkrsView";
import { SettingsView } from "./components/SettingsView";
import { SyncStatus } from "./components/SyncStatus";
import { TestEnvBanner } from "./components/TestEnvBanner";
import { WelcomePage } from "./components/WelcomePage";
import { useOkrI18n } from "./i18n";
import { JournalEditorView, JournalView } from "./lazyViews";
import { getIdlePreloadTargets } from "./prefetch";
import type { OkrStorage } from "./storage";
import { useAppNavigation, type AppPage } from "./useAppNavigation";
import { useAppHandlers } from "./useAppHandlers";
import { useOkrStore } from "./useOkrStore";
import styles from "./App.module.css";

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

  useIdlePreload(getIdlePreloadTargets(locale), { key: locale });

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

  const {
    handleUpdateKeyResult,
    handleSaveObjective,
    handleConfirmSmartImport,
    handleApplyQuarterReview,
    handleOpenJournal,
    askToRestoreHistory,
    handleSaveJournalEntry,
    handleSaveUserName,
    handleExportBackup,
    handleCopyActiveOkrs,
    askToDeleteObjective,
    askToDeleteJournalEntry,
    askToReset,
  } = useAppHandlers({
    store,
    nav,
    toast,
    t,
    intlLocale,
    appVersion,
    setEditing,
    setSmartImportOpen,
    setAiExportOpen,
    setQuarterReviewOpen,
    setToastAction,
    setConfirmation,
  });

  if (store.showWelcome) {
    return (
      <>
        <WelcomePage onAccept={store.acceptWelcome} />
        <TestEnvBanner buildTime={buildTime} />
      </>
    );
  }

  const activeJournalEntry =
    nav.journalEditingId && nav.journalEditingId !== "new"
      ? (store.journals.find((item) => item.id === nav.journalEditingId) ?? null)
      : null;

  return (
    <main className={styles.shell}>
      {nav.breadcrumbs.length > 0 && (
        <Breadcrumb label={t("nav.breadcrumb")} items={nav.breadcrumbs} />
      )}
      <header
        className={nav.canGoBack ? `${styles.header} ${styles.headerWithBack}` : styles.header}
      >
        {nav.canGoBack && (
          <Button
            className={styles.headerBack}
            variant="plain"
            size="compact"
            icon={<ArrowLeft />}
            aria-label={nav.backLabel}
            onClick={nav.goBack}
          >
            {nav.backLabel}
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
