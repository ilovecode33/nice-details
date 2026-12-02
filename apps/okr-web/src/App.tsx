import { Suspense, lazy, useEffect, useState } from "react";
import {
  ActivityIndicator,
  AlertDialog,
  Button,
  Card,
  Deformable,
  DockNavigation,
  EmptyState,
  Toast,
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
import { DashboardView } from "./components/DashboardView";
import { OkrsView } from "./components/OkrsView";
import { SettingsView, type SettingsSubpage } from "./components/SettingsView";
import { SyncStatus } from "./components/SyncStatus";
import { WelcomePage } from "./components/WelcomePage";
import { useOkrI18n } from "./i18n";
import { prefetchLazyViews } from "./prefetch";
import type { OkrStorage } from "./storage/storage";
import { parseSyncLink } from "./sync/realtime";
import { useOkrStore } from "./useOkrStore";
import styles from "./App.module.css";

const ObjectiveEditor = lazy(() =>
  import("./components/ObjectiveEditor").then((module) => ({
    default: module.ObjectiveEditor,
  })),
);
const SyncPanel = lazy(() =>
  import("./components/SyncPanel").then((module) => ({
    default: module.SyncPanel,
  })),
);

/** Bottom-navigation pages. */
type AppPage = "dashboard" | "okrs" | "settings";

interface Confirmation {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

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

  const [page, setPage] = useState<AppPage>("dashboard");
  const [settingsSubpage, setSettingsSubpage] = useState<SettingsSubpage>("home");
  // undefined = closed, null = create a new objective, otherwise the one to edit.
  const [editing, setEditing] = useState<Objective | null | undefined>(undefined);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const [syncLink, setSyncLink] = useState("");
  const [syncStatus, setSyncStatus] = useState<RealtimeStatus | "idle">("idle");

  const appVersion = import.meta.env.PUBLIC_APP_VERSION ?? "0.0.0";
  const appBuild = import.meta.env.PUBLIC_BUILD_TIME;
  const buildTime = formatBuildTime(appBuild, intlLocale);
  const install = useInstallPrompt();
  const appUpdate = useAppUpdate(appVersion, appBuild, {
    // Vitest leaves `import.meta.env.PROD` false, so tests stay offline.
    enabled: Boolean(import.meta.env.PROD),
  });

  useEffect(() => {
    document.title = store.sharedName
      ? t("app.titleWithName", { name: store.sharedName })
      : t("app.title");
  }, [locale, store.sharedName, t]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const room = parseSyncLink(window.location.href);
    if (!room) return;
    setSyncLink(window.location.href);
    setSyncOpen(true);
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }, []);

  useEffect(() => runWhenIdle(() => prefetchLazyViews(locale)), [locale]);

  const title = store.sharedName
    ? t("app.titleWithName", { name: store.sharedName })
    : t("app.title");
  const subpageHeader =
    page === "settings" && settingsSubpage !== "home"
      ? {
          privacy: { title: t("privacy.title"), subtitle: t("privacy.subtitle") },
          help: { title: t("help.title"), subtitle: t("help.subtitle") },
          openSource: {
            title: t("openSource.title"),
            subtitle: t("openSource.subtitle"),
          },
        }[settingsSubpage]
      : null;
  const pageTitle =
    subpageHeader?.title ??
    (page === "dashboard" ? title : page === "okrs" ? t("nav.okrs") : t("nav.settings"));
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
    if (result.changed) {
      toast.show(t("toast.nameSaved"), "success");
    }
    return result.normalized;
  }

  async function handleExportBackup() {
    const ok = await store.exportBackup(appVersion);
    toast.show(t(ok ? "backup.done" : "backup.failed"), ok ? "success" : "danger");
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

  return (
    <main className={styles.shell}>
      <header
        className={
          page === "settings" && settingsSubpage !== "home"
            ? `${styles.header} ${styles.headerWithBack}`
            : styles.header
        }
      >
        {page === "settings" && settingsSubpage !== "home" && (
          <Button
            className={styles.headerBack}
            variant="plain"
            size="compact"
            icon={<ArrowLeft />}
            aria-label={t("settings.back")}
            onClick={() => setSettingsSubpage("home")}
          >
            {t("settings.back")}
          </Button>
        )}
        <div className={styles.headerIntro}>
          <h1>{pageTitle}</h1>
          <p>{pageSubtitle}</p>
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

          {page === "dashboard" && (
            <DashboardView
              objectiveCount={store.objectives.length}
              progress={store.progress}
              completedKrs={store.completedKrs}
              focus={store.focus}
              onViewAllOkrs={() => goToPage("okrs")}
              onEditObjective={setEditing}
            />
          )}

          {page === "okrs" && (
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

          {page === "settings" && (
            <SettingsView
              subpage={settingsSubpage}
              onChangeSubpage={setSettingsSubpage}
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
          <SyncStatus status={syncStatus} onOpen={() => setSyncOpen(true)} />
        </Deformable>
        <DockNavigation
          className={styles.dock}
          label={t("nav.label")}
          activeId={page}
          collapsible={false}
          onSelect={(id) => goToPage(id as AppPage)}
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

      {store.state && (
        <Suspense fallback={null}>
          <SyncPanel
            key={syncLink || "sync-manual"}
            open={syncOpen}
            onClose={() => setSyncOpen(false)}
            onDisconnect={() => {
              setSyncOpen(false);
              setSyncLink("");
            }}
            state={store.state}
            initialRoom={syncLink}
            onStatusChange={setSyncStatus}
            loadStoredRoom={store.loadStoredRoom}
            saveStoredRoom={store.saveStoredRoom}
            clearStoredRoom={store.clearStoredRoom}
            loadStoredDeviceName={store.loadStoredDeviceName}
            saveStoredDeviceName={store.saveStoredDeviceName}
            onRemoteState={store.replaceState}
          />
        </Suspense>
      )}

      {store.state && editing !== undefined && (
        <Suspense fallback={null}>
          <ObjectiveEditor
            key={editing?.id ?? "new"}
            objective={editing}
            onSave={handleSaveObjective}
            onClose={() => setEditing(undefined)}
          />
        </Suspense>
      )}

      {toast.toast && (
        <Toast
          key={toast.toast.id}
          tone={toast.toast.tone}
          message={
            toast.toast.count > 1
              ? t("toast.repeat", {
                  message: toast.toast.message,
                  count: toast.toast.count,
                })
              : toast.toast.message
          }
          visible={toast.visible}
          onDismiss={toast.dismiss}
          onExited={toast.handleExited}
          dismissLabel={t("common.close")}
        />
      )}

      {confirmation && (
        <AlertDialog
          open
          onClose={() => setConfirmation(null)}
          title={confirmation.title}
          message={confirmation.message}
          confirmLabel={confirmation.confirmLabel}
          cancelLabel={t("common.cancel")}
          destructive
          onConfirm={confirmation.onConfirm}
        />
      )}
    </main>
  );
}
