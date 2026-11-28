import { useEffect, useReducer, useState, type ReactNode, type RefObject } from 'react';
import { listReducer, selectionModeReducer } from '@ilovecode33/ui-core';
import {
  ActionSheet,
  ActivityIndicator,
  AlertDialog,
  AspectImage,
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Carousel,
  Checkbox,
  Chip,
  DatePicker,
  Deformable,
  Disclosure,
  Divider,
  EmptyState,
  Field,
  FormField,
  GlassSurface,
  List,
  NavBar,
  NumberField,
  PhotoGrid,
  PhotoViewer,
  Popover,
  ProgressBar,
  RadioGroup,
  SearchBar,
  Segmented,
  Select,
  Skeleton,
  SliderRow,
  Stat,
  StatusStat,
  Stepper,
  Switch,
  TabBar,
  TextArea,
  TextInput,
  Thumbnail,
  Toast,
  useLocale,
} from '@ilovecode33/ui';
import type { DockNavigationHandle, FeedbackTone, ListItem, PhotoItem } from '@ilovecode33/ui-types';
import { CircleDot, Clock, LayoutGrid, Plus, Search } from 'lucide-react';
import type { TranslationKey } from './i18n';
import { group } from './component-groups';
import { LazyPhotoWallDemo } from './lazy-photo-wall';

type Tone = 'warm' | 'ocean' | 'forest' | 'violet' | 'citrus';
type LibraryTab = 'albums' | 'shared' | 'archive';
type AlbumId = 'travel' | 'family' | 'street';

const TONES: Array<{ value: Tone; color: string; key: TranslationKey }> = [
  { value: 'warm', color: '#b23a0a', key: 'tone.warm' },
  { value: 'ocean', color: '#1565c0', key: 'tone.ocean' },
  { value: 'forest', color: '#2e7d32', key: 'tone.forest' },
  { value: 'violet', color: '#6a1b9a', key: 'tone.violet' },
  { value: 'citrus', color: '#8a9a00', key: 'tone.citrus' },
];

const ALBUM_IDS = ['travel', 'family', 'street'] as const;

const PHOTOS: Array<{
  id: string;
  emoji: string;
  color: string;
  key: TranslationKey;
}> = [
  { id: 'p1', emoji: '⛰', color: 'linear-gradient(135deg,#b23a0a,#ff9a76)', key: 'photo.mountains' },
  { id: 'p2', emoji: '≈', color: 'linear-gradient(135deg,#1565c0,#7ab8ff)', key: 'photo.ocean' },
  { id: 'p3', emoji: '♣', color: 'linear-gradient(135deg,#2e7d32,#8fd694)', key: 'photo.forest' },
  { id: 'p4', emoji: '▦', color: 'linear-gradient(135deg,#6a1b9a,#c4a8f0)', key: 'photo.city' },
  { id: 'p5', emoji: '◒', color: 'linear-gradient(135deg,#8a9a00,#d7ff5f)', key: 'photo.desert' },
  { id: 'p6', emoji: '✧', color: 'linear-gradient(135deg,#1b3a6b,#5a7d00)', key: 'photo.night' },
];

function Section({
  id,
  title,
  subtitle,
  children,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="landing__section">
      <h2>{title}</h2>
      {subtitle && <p className="landing__subtitle">{subtitle}</p>}
      {children}
    </section>
  );
}

export type ComponentDetailsProps = {
  /** Opens the source-generated API reference for the selected library export. */
  onOpenReference: (name: string) => void;
  /** The intro sheet lives in App; the overlays card opens it through this. */
  onOpenIntro: () => void;
  /** The floating dock lives in App; the floating card toggles it directly. */
  dockRef: RefObject<DockNavigationHandle | null>;
  dockCollapsed: boolean;
  /** Notifies the wrapper that the real section has mounted and laid out. */
  onReady?: () => void;
};

export function ComponentDetails({ onOpenIntro, onOpenReference, dockRef, dockCollapsed, onReady }: ComponentDetailsProps) {
  const { t } = useLocale();

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  const [buttonAction, setButtonAction] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'archived'>('all');
  const [backup, setBackup] = useState(true);
  const [quality, setQuality] = useState(75);
  const [tone, setTone] = useState<Tone>('warm');
  const [selectValue, setSelectValue] = useState('newest');
  const [checked, setChecked] = useState(true);
  const [visibility, setVisibility] = useState<'private' | 'shared'>('private');
  const [copies, setCopies] = useState(1);
  const [chip, setChip] = useState('favorites');
  const [draftName, setDraftName] = useState('');
  const [draftError, setDraftError] = useState('');
  const [draftSubmitted, setDraftSubmitted] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [notes, setNotes] = useState('');
  const [startDate, setStartDate] = useState('2026-11-21');
  const [budget, setBudget] = useState('12');
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('albums');
  const [listState, dispatchList] = useReducer(listReducer<AlbumId>, {
    items: ALBUM_IDS,
    expandedIds: [] as AlbumId[],
  });
  const [actionOpen, setActionOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [overlayOutcome, setOverlayOutcome] = useState<string | null>(null);
  const [feedbackTone, setFeedbackTone] = useState<FeedbackTone>('info');
  const [toastVisible, setToastVisible] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(true);
  const [feedbackStatus, setFeedbackStatus] = useState<string | null>(null);
  const [selection, dispatchSelection] = useReducer(selectionModeReducer, {
    active: false,
    selectedIds: [] as string[],
  });
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);

  const photoItems: PhotoItem[] = PHOTOS.map((photo) => ({
    id: photo.id,
    alt: t(photo.key),
    emoji: photo.emoji,
    style: { background: photo.color },
  }));
  const albums: Array<ListItem<AlbumId>> = [
    {
      id: 'travel',
      title: t('library.albumTravel'),
      subtitle: `24 ${t('library.photos')}`,
      leading: <span data-ui="thumb" style={{ background: TONES[0].color }}>✈</span>,
      trailing: <Badge tone="accent">24</Badge>,
      expandedContent: t('library.detailsBody'),
    },
    {
      id: 'family',
      title: t('library.albumFamily'),
      subtitle: `12 ${t('library.photos')}`,
      leading: <span data-ui="thumb" style={{ background: TONES[2].color }}>♡</span>,
      trailing: <Badge tone="success">12</Badge>,
      expandedContent: t('library.detailsBody'),
    },
    {
      id: 'street',
      title: t('library.albumStreet'),
      subtitle: `8 ${t('library.photos')}`,
      leading: <span data-ui="thumb" style={{ background: TONES[1].color }}>◫</span>,
      trailing: <Badge>8</Badge>,
      expandedContent: t('library.detailsBody'),
    },
  ];

  const action = (label: string) => {
    setButtonAction(`${t('demo.clicked')}: ${label}`);
  };
  const trimmedSearch = searchText.trim().toLowerCase();
  const matchingAlbums = trimmedSearch
    ? albums.filter((item) => String(item.title).toLowerCase().includes(trimmedSearch))
    : [];
  const activeToneItem = TONES.find((item) => item.value === tone) ?? TONES[0];
  const bannerMessage =
    feedbackTone === 'success'
      ? t('progress.bannerSuccess')
      : feedbackTone === 'danger'
        ? t('progress.bannerDanger')
        : t('progress.banner');
  const toastMessage =
    feedbackTone === 'danger' ? t('progress.toastDanger') : t('progress.toast');
  const selectedAlbum = albums.find((item) => item.id === listState.selectedId);

  return (
    <>
      <Section id="details" title={t('details.title')} subtitle={t('details.subtitle')}>
        <div data-ui="stack stack--lg">
            <div data-ui="row">
              <Button variant="secondary" onClick={() => onOpenReference('TextInput')}>
                {t('reference.title')}
              </Button>
            </div>
            {/* Button */}
            <Card id="group-button" title={t(group('button').title)} subtitle={t(group('button').subtitle)}>
              <div data-ui="stack stack--md">
                <span id="component-button" className="component-anchor" aria-hidden="true" />
                <div data-ui="row">
                  <Button variant="primary" onClick={() => action(t('demo.primary'))}>{t('demo.primary')}</Button>
                  <Button variant="secondary" onClick={() => action(t('demo.secondary'))}>{t('demo.secondary')}</Button>
                  <Button variant="destructive" onClick={() => action(t('demo.destructive'))}>{t('demo.destructive')}</Button>
                  <Button variant="plain" onClick={() => action(t('demo.plain'))}>{t('demo.plain')}</Button>
                </div>
                <Divider />
                <div data-ui="row">
                  <Button icon={<Plus />} onClick={() => action(t('demo.withIcon'))}>{t('demo.withIcon')}</Button>
                  <Button size="compact" onClick={() => action(t('demo.compact'))}>{t('demo.compact')}</Button>
                  <Button disabled>{t('demo.disabled')}</Button>
                </div>
                <Button variant="primary" block onClick={() => action(t('demo.block'))}>{t('demo.block')}</Button>
                {buttonAction && <p data-ui="muted">{buttonAction}</p>}
              </div>
            </Card>

            {/* Card / Layout / Divider */}
            <Card id="group-layout" title={t(group('layout').title)} subtitle={t(group('layout').subtitle)}>
              <div data-ui="stack stack--md">
                <span id="component-card" className="component-anchor" aria-hidden="true" />
                <span id="component-stack-row" className="component-anchor" aria-hidden="true" />
                <div data-ui="stack stack--sm">
                  <span data-ui="muted">{t('demo.layout.subtitle')}</span>
                  <div data-ui="row">
                    <Badge>{t('demo.secondary')}</Badge>
                    <Badge tone="accent">{t('demo.primary')}</Badge>
                  </div>
                </div>
                <span id="component-divider" className="component-anchor" aria-hidden="true" />
                <Divider />
              </div>
            </Card>

            {/* Display */}
            <Card id="group-display" title={t(group('display').title)} subtitle={t(group('display').subtitle)}>
              <div data-ui="stack stack--md">
                <span id="component-stat" className="component-anchor" aria-hidden="true" />
                <span id="component-statusstat" className="component-anchor" aria-hidden="true" />
                <div data-ui="stat-grid">
                  <Stat label={t('upload.albums')} value={12} tone="accent" />
                  <StatusStat label={t('upload.success')} value={24} status="success" />
                  <StatusStat label={t('upload.failed')} value={2} status="danger" />
                </div>
                <span id="component-badge" className="component-anchor" aria-hidden="true" />
                <div data-ui="row">
                  <Badge>{t('settings.all')}</Badge>
                  <Badge tone="success">{t('upload.success')}</Badge>
                  <Badge tone="danger">{t('upload.failed')}</Badge>
                </div>
                <span id="component-emptystate" className="component-anchor" aria-hidden="true" />
                <EmptyState icon={<Search />} title={t('search.emptyTitle')} detail={t('search.emptyDetail')} />
              </div>
            </Card>

            {/* Selection */}
            <Card id="group-selection" title={t(group('selection').title)} subtitle={t(group('selection').subtitle)}>
              <div data-ui="stack stack--lg">
                <span id="component-segmented" className="component-anchor" aria-hidden="true" />
                <Segmented
                  label={t('settings.filter')}
                  value={filter}
                  onChange={setFilter}
                  options={[
                    { value: 'all', label: t('settings.all') },
                    { value: 'active', label: t('settings.active') },
                    { value: 'archived', label: t('settings.archived') },
                  ]}
                />
                <span id="component-switch" className="component-anchor" aria-hidden="true" />
                <Switch checked={backup} onChange={setBackup} label={t('settings.backup')} />
                <span id="component-field" className="component-anchor" aria-hidden="true" />
                <span id="component-select" className="component-anchor" aria-hidden="true" />
                <Field label={t('settings.sort')}>
                  <Select
                    value={selectValue}
                    onChange={(event) => setSelectValue(event.target.value)}
                    options={[
                      { value: 'newest', label: t('settings.newest') },
                      { value: 'oldest', label: t('settings.oldest') },
                      { value: 'name', label: t('settings.byName') },
                    ]}
                  />
                </Field>
                <Field label={t('settings.tone')} hint={t('settings.toneHint')}>
                  <Select<Tone>
                    value={tone}
                    onChange={(event) => setTone(event.target.value)}
                    options={TONES.map((item) => ({
                      value: item.value,
                      label: t(item.key),
                      leading: <span data-ui="color-swatch" style={{ background: item.color }} />,
                    }))}
                  />
                </Field>
                <span id="component-sliderrow" className="component-anchor" aria-hidden="true" />
                <SliderRow label={t('settings.quality')} min={10} max={100} step={5} value={quality} fmt={(v) => `${v}%`} onChange={setQuality} />
                <span id="component-checkbox" className="component-anchor" aria-hidden="true" />
                <Checkbox checked={checked} onChange={setChecked} label={t('create.originals')} />
                <span id="component-radiogroup" className="component-anchor" aria-hidden="true" />
                <RadioGroup
                  label={t('create.visibility')}
                  value={visibility}
                  onChange={setVisibility}
                  options={[
                    { value: 'private', label: t('create.private') },
                    { value: 'shared', label: t('create.shared') },
                  ]}
                />
                <span id="component-chip" className="component-anchor" aria-hidden="true" />
                <div data-ui="row">
                  {['favorites', 'recent', 'hidden'].map((value) => (
                    <Chip key={value} selected={chip === value} onClick={() => setChip(value)}>
                      {t(value === 'favorites' ? 'library.tagFavorites' : value === 'recent' ? 'library.tagRecent' : 'library.tagHidden')}
                    </Chip>
                  ))}
                </div>
                <span id="component-stepper" className="component-anchor" aria-hidden="true" />
                <Stepper label={t('create.copies')} value={copies} min={1} max={5} onChange={setCopies} />
                <Field label={t('settings.expiry')}>
                  <Select
                    value="never"
                    disabled
                    options={[{ value: 'never', label: t('settings.never') }]}
                  />
                </Field>
                <output data-ui="muted" data-testid="selection-summary">
                  {`${t('settings.summary')}: ${filter} · ${backup ? t('settings.on') : t('settings.off')} · ${t(activeToneItem.key)} · ${quality}% · ${visibility} · ${chip} · ${copies}`}
                </output>
              </div>
            </Card>

            {/* Forms */}
            <Card id="group-forms" title={t(group('forms').title)} subtitle={t(group('forms').subtitle)}>
              <form
                data-ui="stack stack--md"
                onSubmit={(event) => {
                  event.preventDefault();
                  const name = draftName.trim();
                  if (!name) {
                    setDraftError(t('create.error'));
                    setDraftSubmitted(null);
                    return;
                  }
                  setDraftError('');
                  setDraftSubmitted(`${t('create.created')}: ${name} · ${copies} · ${startDate} · ${budget}`);
                }}
              >
                <span id="component-formfield" className="component-anchor" aria-hidden="true" />
                <span id="component-textinput" className="component-anchor" aria-hidden="true" />
                <FormField label={t('create.name')} hint={t('create.nameHint')} error={draftError}>
                  <TextInput
                    value={draftName}
                    placeholder={t('create.namePlaceholder')}
                    onChange={(event) => {
                      setDraftName(event.target.value);
                      if (event.target.value.trim()) setDraftError('');
                    }}
                  />
                </FormField>
                <span id="component-searchbar" className="component-anchor" aria-hidden="true" />
                <SearchBar value={searchText} onChange={setSearchText} label={t('create.search')} placeholder={t('create.searchPlaceholder')} />
                {trimmedSearch &&
                  (matchingAlbums.length > 0 ? (
                    <p data-ui="muted" data-testid="search-results">
                      {t('search.matches')}: {matchingAlbums.map((item) => item.title).join(', ')}
                    </p>
                  ) : (
                    <EmptyState icon={<Search />} title={t('search.emptyTitle')} detail={t('search.emptyDetail')} />
                  ))}
                <span id="component-textarea" className="component-anchor" aria-hidden="true" />
                <FormField label={t('create.notes')} hint={t('create.notesHint')}>
                  <TextArea value={notes} rows={3} onChange={(event) => setNotes(event.target.value)} />
                </FormField>
                <div data-ui="stat-grid">
                  <div>
                    <span id="component-datepicker" className="component-anchor" aria-hidden="true" />
                    <FormField label={t('create.date')}>
                      <DatePicker value={startDate} onChange={(event) => setStartDate(event.target.value)} />
                    </FormField>
                  </div>
                  <div>
                    <span id="component-numberfield" className="component-anchor" aria-hidden="true" />
                    <FormField label={t('create.price')}>
                      <NumberField value={budget} min={0} onChange={(event) => setBudget(event.target.value)} />
                    </FormField>
                  </div>
                </div>
                <Button variant="primary" type="submit" block>{t('create.submit')}</Button>
                {draftSubmitted && (
                  <output data-ui="muted" data-testid="form-submitted">{draftSubmitted}</output>
                )}
              </form>
            </Card>

            {/* Navigation */}
            <Card id="group-navigation" title={t(group('navigation').title)} subtitle={t(group('navigation').subtitle)}>
              <div data-ui="stack stack--md">
                <span id="component-navbar" className="component-anchor" aria-hidden="true" />
                <NavBar
                  title={t('library.navTitle')}
                  subtitle={t('library.navSubtitle')}
                  backLabel={t('library.back')}
                  onBack={() => setLibraryTab('albums')}
                  actions={<Badge tone="accent">{t('library.plan')}</Badge>}
                />
                <span id="component-tabbar" className="component-anchor" aria-hidden="true" />
                <TabBar
                  variant="inline"
                  label={t('library.tabsLabel')}
                  value={libraryTab}
                  onChange={setLibraryTab}
                  items={[
                    { value: 'albums', label: t('library.tabAlbums'), icon: <LayoutGrid /> },
                    { value: 'shared', label: t('library.tabShared'), icon: <CircleDot /> },
                    { value: 'archive', label: t('library.tabArchive'), icon: <Clock />, badge: '3' },
                  ]}
                />
                <span id="component-list" className="component-anchor" aria-hidden="true" />
                <span id="component-listrow" className="component-anchor" aria-hidden="true" />
                {libraryTab === 'albums' && (
                  <>
                    <List
                      label={t('library.listLabel')}
                      items={albums}
                      selectedId={listState.selectedId}
                      expandedIds={listState.expandedIds}
                      onSelect={(id) => dispatchList({ type: 'select', value: id })}
                      onToggleExpanded={(id) => dispatchList({ type: 'toggleExpanded', value: id })}
                    />
                    {selectedAlbum && (
                      <p data-ui="muted" data-testid="nav-selected">
                        {t('library.selected')}: {selectedAlbum.title}
                      </p>
                    )}
                  </>
                )}
                {libraryTab === 'shared' && (
                  <p data-ui="muted" data-testid="nav-tab-panel">{t('library.sharedNote')}</p>
                )}
                {libraryTab === 'archive' && (
                  <EmptyState
                    icon={<Clock />}
                    title={t('library.archiveEmptyTitle')}
                    detail={t('library.archiveEmptyDetail')}
                  />
                )}
                <span id="component-disclosure" className="component-anchor" aria-hidden="true" />
                <Disclosure title={t('library.details')} defaultOpen>
                  {t('library.detailsBody')}
                </Disclosure>
                <Disclosure title={t('library.syncDetails')}>
                  {t('library.syncDetailsBody')}
                </Disclosure>
              </div>
            </Card>

            {/* Overlays */}
            <Card id="group-overlays" title={t(group('overlays').title)} subtitle={t(group('overlays').subtitle)}>
              <div data-ui="stack stack--md">
                <div data-ui="row">
                  <span id="component-sheet" className="component-anchor" aria-hidden="true" />
                  <Button variant="secondary" onClick={onOpenIntro}>{t('demo.openSheet')}</Button>
                  <span id="component-actionsheet" className="component-anchor" aria-hidden="true" />
                  <Button variant="secondary" onClick={() => setActionOpen(true)}>{t('demo.openActionSheet')}</Button>
                  <span id="component-alertdialog" className="component-anchor" aria-hidden="true" />
                  <Button variant="destructive" onClick={() => setAlertOpen(true)}>{t('demo.openAlert')}</Button>
                  <div style={{ position: 'relative' }}>
                    <span id="component-popover" className="component-anchor" aria-hidden="true" />
                    <Button variant="plain" aria-expanded={popoverOpen} onClick={() => setPopoverOpen((open) => !open)}>
                      {t('demo.openPopover')}
                    </Button>
                    {popoverOpen && (
                      <Popover open label={t('progress.popover')} onClose={() => setPopoverOpen(false)}>
                        <p data-ui="muted">{t('progress.popoverBody')}</p>
                      </Popover>
                    )}
                  </div>
                </div>
                {overlayOutcome && (
                  <p data-ui="muted" data-testid="overlay-status">
                    {t('overlay.lastOutcome')}: {overlayOutcome}
                  </p>
                )}
              </div>
            </Card>

            {/* Feedback */}
            <Card id="group-feedback" title={t(group('feedback').title)} subtitle={t(group('feedback').subtitle)}>
              <div data-ui="stack stack--md">
                <Segmented
                  label={t('progress.tone')}
                  value={feedbackTone}
                  onChange={setFeedbackTone}
                  options={[
                    { value: 'info', label: t('progress.toneInfo') },
                    { value: 'success', label: t('progress.toneSuccess') },
                    { value: 'danger', label: t('progress.toneDanger') },
                  ]}
                />
                <span id="component-banner" className="component-anchor" aria-hidden="true" />
                {bannerVisible ? (
                  <Banner
                    tone={feedbackTone}
                    message={bannerMessage}
                    actionLabel={t('progress.bannerAction')}
                    onAction={() => {
                      setFeedbackStatus(null);
                      setToastVisible(true);
                    }}
                    onDismiss={() => setBannerVisible(false)}
                  />
                ) : (
                  <Button variant="secondary" onClick={() => setBannerVisible(true)}>
                    {t('progress.restoreBanner')}
                  </Button>
                )}
                <div data-ui="row">
                  <span id="component-activityindicator" className="component-anchor" aria-hidden="true" />
                  <ActivityIndicator label={t('progress.loading')} />
                  <span data-ui="muted">{t('progress.loading')}</span>
                </div>
                <span id="component-progressbar" className="component-anchor" aria-hidden="true" />
                <ProgressBar value={quality} label={t('progress.loading')} />
                <span id="component-skeleton" className="component-anchor" aria-hidden="true" />
                <div data-ui="stack stack--sm">
                  <Skeleton width="70%" />
                  <Skeleton height="12px" />
                </div>
                <span id="component-toast" className="component-anchor" aria-hidden="true" />
                <div data-ui="row">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setFeedbackStatus(null);
                      setToastVisible(true);
                    }}
                  >
                    {t('demo.showToast')}
                  </Button>
                  {feedbackStatus && (
                    <span data-ui="muted" data-testid="feedback-status">{feedbackStatus}</span>
                  )}
                </div>
              </div>
            </Card>

            {/* Floating */}
            <Card id="group-floating" title={t(group('floating').title)} subtitle={t(group('floating').subtitle)}>
              <div data-ui="stack stack--md">
                <span id="component-glasssurface" className="component-anchor" aria-hidden="true" />
                <GlassSurface elevation="raised" className="landing__glass-sample" deform>
                  {t('floating.demoBody')}
                </GlassSurface>
                <span id="component-floatingbar" className="component-anchor" aria-hidden="true" />
                <span id="component-deformable" className="component-anchor" aria-hidden="true" />
                <div data-ui="row">
                  <Deformable axis="x" className="landing__deform-chip">
                    {t('deform.axisX')}
                  </Deformable>
                  <Deformable axis="y" className="landing__deform-chip">
                    {t('deform.axisY')}
                  </Deformable>
                  <Deformable axis="both" className="landing__deform-chip">
                    {t('deform.axisBoth')}
                  </Deformable>
                </div>
                <span id="component-docknavigation" className="component-anchor" aria-hidden="true" />
                <Button
                  variant="secondary"
                  onClick={() => dockRef.current?.toggle()}
                >
                  {dockCollapsed ? t('floating.openDemo') : t('floating.hideDemo')}
                </Button>
              </div>
            </Card>

            <Card id="group-media" title={t(group('media').title)} subtitle={t(group('media').subtitle)}>
              <div data-ui="stack stack--md">
                <div data-ui="row">
                  <span id="component-avatar" className="component-anchor" aria-hidden="true" />
                  <Avatar name="Ada Lovelace" />
                  <Avatar name="Grace Hopper" size="small" />
                  <span id="component-thumbnail" className="component-anchor" aria-hidden="true" />
                  <Thumbnail emoji="🌅" />
                  <Button variant="secondary" onClick={() => dispatchSelection({ type: selection.active ? 'exit' : 'enter' })}>
                    {selection.active ? t('gallery.done') : t('gallery.select')}
                  </Button>
                </div>
                <span id="component-aspectimage" className="component-anchor" aria-hidden="true" />
                <div style={{ maxWidth: 240 }}>
                  <AspectImage style={photoItems[0].style} alt={photoItems[0].alt}>
                    {photoItems[0].emoji}
                  </AspectImage>
                </div>
                <span id="component-photogrid" className="component-anchor" aria-hidden="true" />
                <PhotoGrid
                  items={photoItems}
                  label={t('gallery.gridLabel')}
                  selectionMode={selection.active}
                  selectedIds={selection.selectedIds}
                  onToggle={(id) => dispatchSelection({ type: 'toggle', id })}
                  onOpen={setViewerIndex}
                />
                {selection.active && (
                  <div data-ui="row">
                    <p data-ui="muted" data-testid="selection-count">{t('gallery.selectedCount')}: {selection.selectedIds.length}</p>
                    {selection.selectedIds.length > 0 && (
                      <Button variant="plain" size="compact" onClick={() => dispatchSelection({ type: 'clear' })}>
                        {t('gallery.clear')}
                      </Button>
                    )}
                  </div>
                )}
                <span id="component-photoviewer" className="component-anchor" aria-hidden="true" />
                <span id="component-carousel" className="component-anchor" aria-hidden="true" />
                <Carousel items={photoItems.slice(0, 3)} label={t('gallery.carouselLabel')} index={carouselIndex} onIndexChange={setCarouselIndex} />
              </div>
            </Card>

            <Card id="group-photoWall" title={t(group('photoWall').title)} subtitle={t(group('photoWall').subtitle)}>
              <div data-ui="stack stack--md">
                <span id="component-photowall" className="component-anchor" aria-hidden="true" />
                <span id="component-virtuallight" className="component-anchor" aria-hidden="true" />
                <LazyPhotoWallDemo />
              </div>
            </Card>
        </div>
      </Section>

      <AlertDialog
        open={alertOpen}
        onClose={() => setAlertOpen(false)}
        title={t('confirm.title')}
        message={t('confirm.body')}
        cancelLabel={t('confirm.cancel')}
        confirmLabel={t('confirm.confirm')}
        destructive
        onConfirm={() => {
          setOverlayOutcome(t('confirm.confirm'));
          setAlertOpen(false);
        }}
      />

      <Toast
        tone={feedbackTone}
        message={toastMessage}
        visible={toastVisible}
        actionLabel={t('progress.undo')}
        onAction={() => {
          setToastVisible(false);
          setFeedbackStatus(t('progress.undone'));
        }}
        onDismiss={() => setToastVisible(false)}
      />

      <ActionSheet
        open={actionOpen}
        onClose={() => setActionOpen(false)}
        title={t('progress.actionSheet')}
        actions={[
          { label: t('progress.action1'), onSelect: () => setOverlayOutcome(t('progress.action1')) },
          { label: t('progress.action2'), onSelect: () => setOverlayOutcome(t('progress.action2')), destructive: true },
        ]}
      />

      {viewerIndex !== null && (
        <PhotoViewer
          items={photoItems}
          index={viewerIndex}
          onIndexChange={setViewerIndex}
          onClose={() => setViewerIndex(null)}
          title={t('gallery.viewerLabel')}
        />
      )}
    </>
  );
}
