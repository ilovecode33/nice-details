import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccentSwitcher,
  ActivityIndicator,
  AlertDialog,
  Button,
  Card,
  Deformable,
  DockNavigation,
  EmptyState,
  ProgressBar,
  Select,
  Stat,
  TextInput,
  ThemeSwitcher,
  Toast,
  useThemeChrome,
  useToast,
} from '@ilovecode33/ui';
import {
  collectPeriods,
  createSampleState,
  deleteObjective,
  keyResultProgress,
  objectiveProgress,
  objectiveQuarters,
  overallProgress,
  periodProgress,
  sortObjectives,
  type KeyResult,
  type Objective,
  type ObjectiveSort,
  type OKRState,
} from '@ilovecode33/okr-shared';
import { parseSyncLink, type RealtimeStatus } from './realtime';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Download,
  LayoutDashboard,
  ListChecks,
  MonitorDown,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  Target,
} from 'lucide-react';
import {
  isNewerVersion,
  useAppUpdate,
} from '@ilovecode33/app-updates';
import { SyncStatus } from './components/SyncStatus';
import { DocumentPage } from './components/DocumentPage';
import { WelcomePage } from './components/WelcomePage';
import { acceptPrivacy, needsWelcome, type OnboardingRead } from './onboarding';
import { createBackup } from './backup';
import { downloadBlob } from './download';
import { runWhenIdle } from './idle';
import { prefetchLazyViews } from './prefetch';

const ObjectiveCard = lazy(() =>
  import('./components/ObjectiveCard').then((module) => ({
    default: module.ObjectiveCard,
  })),
);
const ObjectiveEditor = lazy(() =>
  import('./components/ObjectiveEditor').then((module) => ({
    default: module.ObjectiveEditor,
  })),
);
const SyncPanel = lazy(() =>
  import('./components/SyncPanel').then((module) => ({
    default: module.SyncPanel,
  })),
);
import { LOCALES, LOCALE_NAMES, useOkrI18n } from './i18n';
import { formatBuildTime } from './buildInfo';
import { useInstallPrompt } from './useInstallPrompt';
import { getOkrStorage, type OkrStorage, type StoredSyncRoom } from './storage';
import styles from './App.module.css';

const ALL_PERIODS = 'all';
const EMPTY_OBJECTIVES: Objective[] = [];

/** Bottom-navigation pages. */
type AppPage = 'dashboard' | 'okrs' | 'settings';

/** Sub-screens inside Settings. */
type SettingsView = 'home' | 'privacy' | 'help' | 'openSource';

interface Confirmation {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

function sameKeyResult(left: KeyResult, right: KeyResult): boolean {
  return (
    left.title === right.title &&
    left.start === right.start &&
    left.target === right.target &&
    left.current === right.current &&
    left.weight === right.weight &&
    (left.description ?? '') === (right.description ?? '')
  );
}

export interface AppProps {
  /** Injected in tests; the app normally opens IndexedDB lazily. */
  storage?: OkrStorage;
}

export function App({ storage }: AppProps = {}) {
  const { locale, setLocale, intlLocale, t } = useOkrI18n();
  useThemeChrome();
  const toast = useToast();
  const [state, setState] = useState<OKRState | null>(null);
  const [page, setPage] = useState<AppPage>('dashboard');
  const [settingsView, setSettingsView] = useState<SettingsView>('home');
  const [onboarding, setOnboarding] = useState<OnboardingRead>({ status: 'none' });
  const [onboardingLoaded, setOnboardingLoaded] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const appVersion = import.meta.env.PUBLIC_APP_VERSION ?? '0.0.0';
  const appBuild = import.meta.env.PUBLIC_BUILD_TIME;
  const buildTime = formatBuildTime(appBuild, intlLocale);
  const install = useInstallPrompt();
  const appUpdate = useAppUpdate(appVersion, appBuild, {
    // rstest leaves `import.meta.env.PROD` unset, so tests stay offline.
    enabled: Boolean(import.meta.env.PROD),
  });
  const [period, setPeriod] = useState(ALL_PERIODS);
  const [sort, setSort] = useState<ObjectiveSort>('updated');
  // undefined = closed, null = create a new objective, otherwise the one to edit.
  const [editing, setEditing] = useState<Objective | null | undefined>(undefined);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const [syncLink, setSyncLink] = useState('');
  const [syncStatus, setSyncStatus] = useState<RealtimeStatus | 'idle'>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const storageRef = useRef<OkrStorage | null>(storage ?? null);
  const loadedRef = useRef(false);
  const viewLoadedRef = useRef(false);

  const loadStoredRoom = useCallback(async () => {
    return (await storageRef.current?.loadSyncRoom()) ?? null;
  }, []);
  const saveStoredRoom = useCallback(async (room: StoredSyncRoom) => {
    await storageRef.current?.saveSyncRoom(room);
  }, []);
  const clearStoredRoom = useCallback(async () => {
    await storageRef.current?.clearSyncRoom();
  }, []);
  const loadStoredDeviceName = useCallback(async () => {
    return (await storageRef.current?.loadDeviceName()) ?? null;
  }, []);
  const saveStoredDeviceName = useCallback(async (name: string) => {
    await storageRef.current?.saveDeviceName(name);
  }, []);

  const sharedName = state?.profile?.name?.trim() ?? '';
  useEffect(() => {
    setNameDraft(sharedName);
  }, [sharedName]);
  useEffect(() => {
    document.title = sharedName
      ? t('app.titleWithName', { name: sharedName })
      : t('app.title');
  }, [locale, sharedName, t]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const room = parseSyncLink(window.location.href);
    if (!room) return;
    setSyncLink(window.location.href);
    setSyncOpen(true);
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}`,
    );
  }, []);

  useEffect(() => runWhenIdle(() => prefetchLazyViews(locale)), [locale]);

  useEffect(() => {
    let cancelled = false;
    loadedRef.current = false;
    viewLoadedRef.current = false;
    storageRef.current = storage ?? null;
    setState(null);
    setLoadError(null);
    setSaveError(null);
    setOnboarding({ status: 'none' });
    setOnboardingLoaded(false);

    const pending = storage ? Promise.resolve(storage) : getOkrStorage();
    pending
      .then(async (current) => {
        const [loaded, view, onboardingState] = await Promise.all([
          current.load(),
          current.loadView(),
          current.loadOnboarding(),
        ]);
        if (cancelled) return;
        storageRef.current = current;
        setState(loaded);
        setOnboarding(onboardingState);
        setOnboardingLoaded(true);
        if (view) {
          setSort(view.sort);
          setPeriod(
            view.period === ALL_PERIODS ||
              collectPeriods(loaded.objectives).includes(view.period)
              ? view.period
              : ALL_PERIODS,
          );
        }
        viewLoadedRef.current = true;
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : String(error));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [storage, attempt]);

  useEffect(() => {
    if (!viewLoadedRef.current || !storageRef.current) return;
    void storageRef.current.saveView({ period, sort });
  }, [period, sort]);

  useEffect(() => {
    if (!state || !storageRef.current) return;
    if (!loadedRef.current) {
      // The first effect after load is the loaded state itself; do not rewrite it.
      loadedRef.current = true;
      return;
    }
    void storageRef.current.save(state).then(
      () => setSaveError(null),
      (error: unknown) =>
        setSaveError(error instanceof Error ? error.message : String(error)),
    );
  }, [state]);

  const objectives = state?.objectives ?? EMPTY_OBJECTIVES;
  const periods = useMemo(() => collectPeriods(objectives), [objectives]);
  const visible = useMemo(() => {
    const filtered =
      period === ALL_PERIODS
        ? objectives
        : objectives.filter((item) =>
            objectiveQuarters(item).includes(period),
          );
    return sortObjectives(filtered, sort);
  }, [objectives, period, sort]);
  const focus = useMemo(
    () =>
      objectives
        .map((objective) => ({
          objective,
          timing: periodProgress(objective.startDate, objective.endDate),
        }))
        .filter((item) => item.timing.status === 'active')
        .sort((a, b) => a.timing.daysLeft - b.timing.daysLeft),
    [objectives],
  );
  const title = sharedName
    ? t('app.titleWithName', { name: sharedName })
    : t('app.title');
  const settingsSubpage =
    page === 'settings' && settingsView !== 'home'
      ? {
          privacy: { title: t('privacy.title'), subtitle: t('privacy.subtitle') },
          help: { title: t('help.title'), subtitle: t('help.subtitle') },
          openSource: {
            title: t('openSource.title'),
            subtitle: t('openSource.subtitle'),
          },
        }[settingsView]
      : null;
  const pageTitle =
    settingsSubpage?.title ??
    (page === 'dashboard'
      ? title
      : page === 'okrs'
        ? t('nav.okrs')
        : t('nav.settings'));
  const pageSubtitle =
    settingsSubpage?.subtitle ??
    (page === 'dashboard'
      ? t('app.subtitle')
      : page === 'okrs'
        ? t('okrs.subtitle')
        : t('settings.subtitle'));

  const progress = state ? Math.round(overallProgress(objectives) * 100) : 0;
  const completedKrs = objectives.reduce(
    (count, item) =>
      count + item.keyResults.filter((kr) => keyResultProgress(kr) >= 1).length,
    0,
  );
  const periodOptions = [
    { value: ALL_PERIODS, label: t('toolbar.allPeriods') },
    ...periods.map((value) => ({ value, label: value })),
  ];
  const sortOptions: Array<{ value: ObjectiveSort; label: string }> = [
    { value: 'updated', label: t('sort.updated') },
    { value: 'progress', label: t('sort.progress') },
    { value: 'title', label: t('sort.title') },
  ];

  function patchObjective(id: string, patch: (objective: Objective) => Objective) {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        objectives: prev.objectives.map((objective) =>
          objective.id === id
            ? { ...patch(objective), updatedAt: new Date().toISOString() }
            : objective,
        ),
      };
    });
  }

  function updateKeyResult(objectiveId: string, krId: string, current: number) {
    patchObjective(objectiveId, (currentObjective) => ({
      ...currentObjective,
      keyResults: currentObjective.keyResults.map((kr) =>
        kr.id === krId
          ? { ...kr, current, updatedAt: new Date().toISOString() }
          : kr,
      ),
    }));
    toast.show(t('toast.progressSaved'), 'success');
  }

  function saveObjective(next: Objective) {
    setState((prev) => {
      if (!prev) return prev;
      const now = new Date().toISOString();
      const existing = prev.objectives.find(
        (objective) => objective.id === next.id,
      );
      // Unchanged key results keep their timestamp, so a concurrent edit on
      // another device still wins the merge for them.
      const keyResults = next.keyResults.map((keyResult) => {
        const before = existing?.keyResults.find(
          (item) => item.id === keyResult.id,
        );
        if (before && sameKeyResult(before, keyResult)) {
          return {
            ...keyResult,
            updatedAt: before.updatedAt ?? existing?.updatedAt ?? now,
          };
        }
        return { ...keyResult, updatedAt: now };
      });
      const saved: Objective = { ...next, keyResults };
      return {
        ...prev,
        objectives: existing
          ? prev.objectives.map((objective) =>
              objective.id === saved.id ? saved : objective,
            )
          : [...prev.objectives, saved],
      };
    });
    setEditing(undefined);
    toast.show(t('toast.objectiveSaved'), 'success');
  }

  function saveUserName() {
    const name = nameDraft.trim().slice(0, 40);
    setNameDraft(name);
    if (name === sharedName) return;
    // The profile lives in the synced document, so the other device sees the
    // same title after the merge.
    setState((prev) =>
      prev
        ? { ...prev, profile: { name, updatedAt: new Date().toISOString() } }
        : prev,
    );
    toast.show(t('toast.nameSaved'), 'success');
  }

  /** Saves every stored value into one zip the user keeps locally. */
  async function exportBackup() {
    const current = storageRef.current;
    if (!current) return;
    try {
      const backup = await createBackup(current, { appVersion });
      downloadBlob(backup.fileName, backup.blob);
      toast.show(t('backup.done'), 'success');
    } catch {
      toast.show(t('backup.failed'), 'danger');
    }
  }

  function askToDeleteObjective(objective: Objective) {
    setConfirmation({
      title: t('confirm.deleteObjective.title'),
      message: t('confirm.deleteObjective.message', { title: objective.title }),
      confirmLabel: t('common.delete'),
      onConfirm: () =>
        setState((prev) =>
          prev ? deleteObjective(prev, objective.id) : prev,
        ),
    });
  }

  function askToReset() {
    setConfirmation({
      title: t('confirm.reset.title'),
      message: t('confirm.reset.message'),
      confirmLabel: t('common.reset'),
      onConfirm: () => {
        setSaveError(null);
        setState(createSampleState());
        setPeriod(ALL_PERIODS);
        setSort('updated');
      },
    });
  }

  const showWelcome =
    state !== null && onboardingLoaded && needsWelcome(onboarding);

  function retryLoad() {
    setAttempt((value) => value + 1);
  }

  async function acceptWelcome() {
    const record = acceptPrivacy();
    await storageRef.current?.saveOnboarding({
      privacyAcceptedAt: record.privacyAcceptedAt,
      privacyVersion: record.privacyVersion,
    });
    setOnboarding({ status: 'ok', value: record });
  }

  function goToPage(next: AppPage) {
    setPage(next);
    setSettingsView('home');
  }

  if (showWelcome) return <WelcomePage onAccept={acceptWelcome} />;

  return (
    <main className={styles.shell}>
      <header
        className={
          page === 'settings' && settingsView !== 'home'
            ? `${styles.header} ${styles.headerWithBack}`
            : styles.header
        }
      >
        {page === 'settings' && settingsView !== 'home' && (
          <Button
            className={styles.headerBack}
            variant="plain"
            size="compact"
            icon={<ArrowLeft />}
            aria-label={t('settings.back')}
            onClick={() => setSettingsView('home')}
          >
            {t('settings.back')}
          </Button>
        )}
        <div className={styles.headerIntro}>
          <h1>{pageTitle}</h1>
          <p>{pageSubtitle}</p>
        </div>
      </header>

      {state === null ? (
        <Card>
          <div className={styles.status}>
            {loadError ? (
              <>
                <EmptyState
                  icon={<AlertTriangle />}
                  title={t('loadError.title')}
                  detail={loadError}
                />
                <Button variant="primary" onClick={retryLoad}>
                  {t('loadError.retry')}
                </Button>
              </>
            ) : (
              <ActivityIndicator label={t('loading')} />
            )}
          </div>
        </Card>
      ) : (
        <>
          {saveError && (
            <p className={styles.storageError} role="alert">
              {t('saveError', { error: saveError })}
            </p>
          )}

          {page === 'dashboard' && (
            <>
              <section className={styles.summary} aria-label={t('summary.aria')}>
                <Stat
                  label={t('summary.objectives')}
                  value={objectives.length}
                  tone="accent"
                />
                <div className={styles.summaryProgress}>
                  <span className={styles.summaryValue}>{progress}%</span>
                  <span className={styles.summaryLabel}>
                    {t('summary.overallProgress')}
                  </span>
                  <ProgressBar
                    value={progress}
                    label={t('summary.overallProgress')}
                  />
                </div>
                <Stat
                  label={t('summary.completedKeyResults')}
                  value={completedKrs}
                  tone="success"
                />
              </section>

              <section className={styles.focus} aria-label={t('dashboard.focus')}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>{t('dashboard.focus')}</h2>
                  <Button variant="plain" onClick={() => goToPage('okrs')}>
                    {t('dashboard.viewAll')}
                  </Button>
                </div>
                {focus.length === 0 ? (
                  <Card>
                    <div className={styles.empty}>
                      <EmptyState
                        icon={<Target />}
                        title={t('dashboard.empty')}
                        detail={t('empty.detail')}
                      />
                    </div>
                  </Card>
                ) : (
                  <div className={styles.focusList}>
                    {focus.map(({ objective, timing }) => {
                      const value = Math.round(objectiveProgress(objective) * 100);
                      return (
                        <Card key={objective.id}>
                          <div className={styles.focusCard}>
                            <div className={styles.focusTitleRow}>
                              <span className={styles.focusTitle}>
                                {objective.title}
                              </span>
                              <Button
                                size="compact"
                                variant="plain"
                                icon={<Pencil />}
                                aria-label={t('objective.editLabel', {
                                  title: objective.title,
                                })}
                                onClick={() => setEditing(objective)}
                              >
                                {t('common.edit')}
                              </Button>
                            </div>
                            <ProgressBar
                              value={value}
                              label={t('objective.progress', {
                                title: objective.title,
                              })}
                            />
                            <span className={styles.focusMeta}>
                              {timing.daysLeft === 1
                                ? t('objective.dayLeft', { days: 1 })
                                : t('objective.daysLeft', {
                                    days: timing.daysLeft,
                                  })}
                            </span>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          {page === 'okrs' && (
            <>
              <section className={styles.toolbar} aria-label={t('toolbar.aria')}>
                <div className={styles.field}>
                  <span className={styles.fieldLabel}>{t('toolbar.period')}</span>
                  <Select
                    aria-label={t('toolbar.filterAria')}
                    value={period}
                    options={periodOptions}
                    onChange={(event) => setPeriod(event.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <span className={styles.fieldLabel}>{t('toolbar.sort')}</span>
                  <Select<ObjectiveSort>
                    aria-label={t('toolbar.sortAria')}
                    value={sort}
                    options={sortOptions}
                    onChange={(event) => setSort(event.target.value)}
                  />
                </div>
                <Button
                  variant="primary"
                  onClick={() => setEditing(null)}
                  icon={<Plus />}
                >
                  {t('toolbar.newObjective')}
                </Button>
                {import.meta.env.DEV && (
                  <Button variant="plain" onClick={askToReset} icon={<RotateCcw />}>
                    {t('toolbar.reset')}
                  </Button>
                )}
              </section>

              {visible.length === 0 ? (
                <Card>
                  <div className={styles.empty}>
                    <EmptyState
                      icon={<Target />}
                      title={
                        objectives.length
                          ? t('empty.noPeriod')
                          : t('empty.noObjectives')
                      }
                      detail={t('empty.detail')}
                    />
                    <Button
                      variant="primary"
                      onClick={() => setEditing(null)}
                      icon={<Plus />}
                    >
                      {t('toolbar.newObjective')}
                    </Button>
                  </div>
                </Card>
              ) : (
                <Suspense fallback={<ActivityIndicator label={t('loading')} />}>
                  <section className={styles.list} aria-label={t('list.aria')}>
                    {visible.map((objective) => (
                      <ObjectiveCard
                        key={objective.id}
                        objective={objective}
                        onEdit={() => setEditing(objective)}
                        onDelete={() => askToDeleteObjective(objective)}
                        onUpdateKr={(krId, current) =>
                          updateKeyResult(objective.id, krId, current)
                        }
                      />
                    ))}
                  </section>
                </Suspense>
              )}
            </>
          )}

          {page === 'settings' && (
            <div className={styles.settings}>
              {settingsView === 'home' ? (
                <>
              <Card className={styles.settingsCard} title={t('settings.profile')}>
                <div className={styles.settingsList}>
                  <div className={styles.settingsRow}>
                    <span className={styles.settingsLabel}>
                      {t('settings.userName')}
                    </span>
                    <div className={styles.settingsControl}>
                      <TextInput
                        className={styles.settingsSelect}
                        aria-label={t('settings.userName')}
                        value={nameDraft}
                        maxLength={40}
                        placeholder={t('settings.userNamePlaceholder')}
                        onChange={(event) => setNameDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') saveUserName();
                        }}
                      />
                      <Button
                        variant="secondary"
                        onClick={saveUserName}
                        disabled={nameDraft.trim() === sharedName}
                      >
                        {t('common.save')}
                      </Button>
                    </div>
                  </div>
                  <p className={styles.settingsHint}>{t('settings.userNameHint')}</p>
                </div>
              </Card>

              <Card className={styles.settingsCard} title={t('settings.preferences')}>
                <div className={styles.settingsList}>
                  <div className={styles.settingsRow}>
                    <span className={styles.settingsLabel}>{t('theme.group')}</span>
                    <div className={styles.settingsControl}>
                      <ThemeSwitcher
                        labels={{
                          group: t('theme.group'),
                          system: t('theme.system'),
                          light: t('theme.light'),
                          dark: t('theme.dark'),
                        }}
                      />
                    </div>
                  </div>
                  <div className={styles.settingsRow}>
                    <span className={styles.settingsLabel}>{t('accent.group')}</span>
                    <div className={styles.settingsControl}>
                      <AccentSwitcher
                        labels={{
                          group: t('accent.group'),
                          warmth: t('accent.warmth'),
                          serenity: t('accent.serenity'),
                          growth: t('accent.growth'),
                          gentle: t('accent.gentle'),
                          vitality: t('accent.vitality'),
                        }}
                      />
                    </div>
                  </div>
                  <div className={styles.settingsRow}>
                    <span className={styles.settingsLabel}>{t('app.language')}</span>
                    <div className={styles.settingsControl}>
                      <Select
                        className={styles.settingsSelect}
                        aria-label={t('app.language')}
                        value={locale}
                        options={LOCALES.map((value) => ({
                          value,
                          label: LOCALE_NAMES[value],
                        }))}
                        onChange={(event) => setLocale(event.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </Card>

              <Card className={styles.settingsCard} title={t('install.title')}>
                {install.installed ? (
                  <div className={styles.settingsList}>
                    <div className={styles.settingsRow}>
                      <p className={styles.installState}>
                        <Check size={16} aria-hidden="true" />
                        {t('install.installed')}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className={styles.settingsList}>
                    <div
                      className={`${styles.settingsRow} ${styles.settingsRowWideAction}`}
                    >
                      <span className={styles.settingsDoc}>
                        <span className={styles.installHint}>{t('install.hint')}</span>
                        {!install.canPrompt && (
                          <span className={styles.settingsHint}>
                            {install.ios ? t('install.ios') : t('install.manual')}
                          </span>
                        )}
                      </span>
                      {install.canPrompt && (
                        <Button
                          variant="primary"
                          icon={<MonitorDown />}
                          onClick={() => void install.prompt()}
                        >
                          {t('install.action')}
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </Card>

              <Card className={styles.settingsCard} title={t('settings.about')}>
                <div className={styles.settingsList}>
                  <div className={styles.settingsRow}>
                    <span className={styles.settingsLabel}>
                      {t('settings.version')}
                    </span>
                    <span className={styles.version}>{appVersion}</span>
                  </div>
                  {buildTime && (
                    <div className={styles.settingsRow}>
                      <span className={styles.settingsLabel}>
                        {t('settings.built')}
                      </span>
                      <span className={styles.version}>{buildTime}</span>
                    </div>
                  )}
                  <div className={styles.settingsRow}>
                    <span className={styles.settingsLabel}>
                      {t('settings.updates')}
                    </span>
                    <span className={styles.installHint} role="status">
                      {appUpdate.checking
                        ? t('settings.updateChecking')
                        : appUpdate.updateReady
                          ? appUpdate.latestVersion &&
                            isNewerVersion(appUpdate.latestVersion, appVersion)
                            ? t('settings.updateAvailable', {
                                version: appUpdate.latestVersion,
                              })
                            : t('settings.updateReady')
                          : appUpdate.checkFailed
                            ? appUpdate.latestVersion
                              ? t('settings.updateLastKnown', {
                                  version: appUpdate.latestVersion,
                                })
                              : t('settings.updateFailed')
                            : appUpdate.latestVersion
                              ? t('settings.updateCurrent', {
                                  version: appUpdate.latestVersion,
                                })
                              : t('settings.updateHint')}
                    </span>
                    {appUpdate.updateReady && (
                      <Button
                        variant="primary"
                        onClick={appUpdate.update}
                        disabled={appUpdate.checking}
                      >
                        {t('settings.updateNow')}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>

              <Card className={styles.settingsCard} title={t('settings.documents')}>
                <div className={styles.settingsList}>
                  <div className={styles.settingsRow}>
                    <span className={styles.settingsDoc}>
                      <span className={styles.settingsLabel}>
                        {t('settings.privacyTitle')}
                      </span>
                    </span>
                    <Button
                      variant="plain"
                      onClick={() => setSettingsView('privacy')}
                    >
                      {t('settings.viewPrivacy')}
                    </Button>
                  </div>
                  <div className={styles.settingsRow}>
                    <span className={styles.settingsDoc}>
                      <span className={styles.settingsLabel}>
                        {t('settings.helpTitle')}
                      </span>
                    </span>
                    <Button
                      variant="plain"
                      onClick={() => setSettingsView('help')}
                    >
                      {t('settings.viewHelp')}
                    </Button>
                  </div>
                  <div className={styles.settingsRow}>
                    <span className={styles.settingsDoc}>
                      <span className={styles.settingsLabel}>
                        {t('settings.openSourceTitle')}
                      </span>
                    </span>
                    <Button
                      variant="plain"
                      onClick={() => setSettingsView('openSource')}
                    >
                      {t('settings.viewOpenSource')}
                    </Button>
                  </div>
                </div>
              </Card>

              <Card className={styles.settingsCard} title={t('settings.backup')}>
                <div className={styles.settingsList}>
                  <div
                    className={`${styles.settingsRow} ${styles.settingsRowWideAction}`}
                  >
                    <span className={styles.settingsDoc}>
                      <span className={styles.settingsHint}>
                        {t('settings.backupHint')}
                      </span>
                    </span>
                    <Button
                      variant="primary"
                      icon={<Download />}
                      onClick={() => void exportBackup()}
                    >
                      {t('settings.exportBackup')}
                    </Button>
                  </div>
                </div>
              </Card>
                </>
              ) : (
                <div className={styles.settingsSubpage}>
                  {settingsView === 'privacy' && (
                    <DocumentPage kind="privacy" label={t('privacy.title')} />
                  )}
                  {settingsView === 'help' && (
                    <DocumentPage kind="help" label={t('help.title')} />
                  )}
                  {settingsView === 'openSource' && (
                    <DocumentPage
                      kind="openSource"
                      label={t('openSource.title')}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <div className={styles.bottomBar}>
        <Deformable touchAction="pan-y">
          <SyncStatus status={syncStatus} onOpen={() => setSyncOpen(true)} />
        </Deformable>
        <DockNavigation
          className={styles.dock}
          label={t('nav.label')}
          activeId={page}
          collapsible={false}
          onSelect={(id) => goToPage(id as AppPage)}
          items={[
            {
              id: 'dashboard',
              label: (
                <span className="ui-sr-only">{t('nav.dashboard')}</span>
              ),
              icon: (
                <span className={styles.navIcon}>
                  <LayoutDashboard size={18} />
                </span>
              ),
            },
            {
              id: 'okrs',
              label: <span className="ui-sr-only">{t('nav.okrs')}</span>,
              icon: (
                <span className={styles.navIcon}>
                  <ListChecks size={18} />
                </span>
              ),
            },
            {
              id: 'settings',
              label: <span className="ui-sr-only">{t('nav.settings')}</span>,
              icon: (
                <span className={styles.navIcon}>
                  <Settings size={18} />
                </span>
              ),
            },
          ]}
        />
      </div>

      {state && (
        <Suspense fallback={null}>
          <SyncPanel
            key={syncLink || 'sync-manual'}
            open={syncOpen}
            onClose={() => setSyncOpen(false)}
            onDisconnect={() => {
              setSyncOpen(false);
              setSyncLink('');
            }}
            state={state}
            initialRoom={syncLink}
            onStatusChange={setSyncStatus}
            loadStoredRoom={loadStoredRoom}
            saveStoredRoom={saveStoredRoom}
            clearStoredRoom={clearStoredRoom}
            loadStoredDeviceName={loadStoredDeviceName}
            saveStoredDeviceName={saveStoredDeviceName}
            onRemoteState={(next) => setState(next)}
          />
        </Suspense>
      )}

      {state && editing !== undefined && (
        <Suspense fallback={null}>
          <ObjectiveEditor
            key={editing?.id ?? 'new'}
            objective={editing}
            onSave={saveObjective}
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
              ? t('toast.repeat', {
                  message: toast.toast.message,
                  count: toast.toast.count,
                })
              : toast.toast.message
          }
          visible={toast.visible}
          onDismiss={toast.dismiss}
          onExited={toast.handleExited}
          dismissLabel={t('common.close')}
        />
      )}

      {confirmation && (
        <AlertDialog
          open
          onClose={() => setConfirmation(null)}
          title={confirmation.title}
          message={confirmation.message}
          confirmLabel={confirmation.confirmLabel}
          cancelLabel={t('common.cancel')}
          destructive
          onConfirm={confirmation.onConfirm}
        />
      )}
    </main>
  );
}
