import { useEffect, useState } from "react";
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
import type { Objective, RealtimeStatus } from "@ilovecode33/okr-shared";
import {
  formatBuildTime,
  runWhenIdle,
  useAppUpdate,
  useInstallPrompt,
} from "@ilovecode33/app-updates";
import { AlertTriangle, ArrowLeft, LayoutDashboard, ListChecks, Settings } from "lucide-react";
import { copyActiveOkrsForAi } from "./aiCopy";
import { AppOverlays, type AppConfirmation } from "./components/AppOverlays";
import { DashboardView } from "./components/DashboardView";
import { OkrsView } from "./components/OkrsView";
import { SettingsView } from "./components/SettingsView";
import { SyncStatus } from "./components/SyncStatus";
import { WelcomePage } from "./components/WelcomePage";
import { useOkrI18n } from "./i18n";
import { prefetchLazyViews } from "./prefetch";
import type { OkrStorage } from "./storage";
import { useAppNavigation, type AppPage } from "./useAppNavigation";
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

  function handleUpdateKeyResult(objectiveId: string, krId: string, current: number) {
    store.updateKeyResult(objectiveId, krId, current);
    toast.show(t("toast.progressSaved"), "success");
  }

  function handleSaveObjective(next: Objective) {
    store.saveObjective(next);
    setEditing(undefined);
    toast.show(t("toast.objectiveSaved"), "success");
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

  async function handleCopyActiveOkrs() {
    const result = await copyActiveOkrsForAi(store.objectives, {
      ownerName: store.sharedName,
      locale: intlLocale,
      t,
    });
    if (result === "copied") toast.show(t("toast.activeOkrsCopied"), "success");
    else if (result === "failed") toast.show(t("toast.copyFailed"), "danger");
  }

  function askToDeleteObjective(objective: Objective) {
    setConfirmation({
      title: t("confirm.deleteObjective.title"),
      message: t("confirm.deleteObjective.message", { title: objective.title }),
      confirmLabel: t("common.delete"),
      onConfirm: () => store.removeObjective(objective.id),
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

  if (store.showWelcome) return <WelcomePage onAccept={store.acceptWelcome} />;

  const showSettingsBack = nav.page === "settings" && nav.settingsSubpage !== "home";

  return (
    <main className={styles.shell}>
      <header
        className={showSettingsBack ? `${styles.header} ${styles.headerWithBack}` : styles.header}
      >
        {showSettingsBack && (
          <Button
            className={styles.headerBack}
            variant="plain"
            size="compact"
            icon={<ArrowLeft />}
            aria-label={t("settings.back")}
            onClick={() => nav.setSettingsSubpage("home")}
          >
            {t("settings.back")}
          </Button>
        )}
        <div className={styles.headerIntro}>
          <h1>{nav.pageTitle}</h1>
          <p>{nav.pageSubtitle}</p>
        </div>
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
          {nav.page === "dashboard" && (
            <DashboardView
              objectiveCount={store.objectives.length}
              progress={store.progress}
              completedKrs={store.completedKrs}
              focus={store.focus}
              onViewAllOkrs={() => nav.goToPage("okrs")}
              onEditObjective={setEditing}
              onCopyActiveOkrs={() => void handleCopyActiveOkrs()}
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
              onEditObjective={setEditing}
              onDeleteObjective={askToDeleteObjective}
              onUpdateKeyResult={handleUpdateKeyResult}
              onResetSample={askToReset}
            />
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
            />
          )}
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
        toast={toast}
        confirmation={confirmation}
        onCloseConfirmation={() => setConfirmation(null)}
      />
    </main>
  );
}
