import { type ComponentType, useState } from 'react';
import {
  ActionSheet,
  AlertDialog,
  Banner,
  Button,
  Carousel,
  Checkbox,
  Chip,
  Disclosure,
  DockNavigation,
  FormField,
  List,
  PhotoGrid,
  Popover,
  RadioGroup,
  Segmented,
  Select,
  Sheet,
  SliderRow,
  Stepper,
  Switch,
  TabBar,
  TextArea,
  TextInput,
  Toast,
} from '@ilovecode33/ui';
import type { PhotoItem } from '@ilovecode33/ui-types';
import type { TranslationKey } from './i18n';
import styles from './ComponentReference.module.css';

type Translate = (key: TranslationKey) => string;
type PreviewProps = { t: Translate };
type BannerTone = 'info' | 'success' | 'danger';

function ButtonPreview({ t }: PreviewProps) {
  const [lastAction, setLastAction] = useState<string | null>(null);
  return (
    <div className={styles['reference__preview-stack']}>
      <div className={styles['reference__preview-row']}>
        <Button variant="primary" onClick={() => setLastAction(t('demo.primary'))}>
          {t('demo.primary')}
        </Button>
        <Button variant="secondary" onClick={() => setLastAction(t('demo.secondary'))}>
          {t('demo.secondary')}
        </Button>
        <Button variant="destructive" onClick={() => setLastAction(t('demo.destructive'))}>
          {t('demo.destructive')}
        </Button>
        <Button variant="plain" onClick={() => setLastAction(t('demo.plain'))}>
          {t('demo.plain')}
        </Button>
      </div>
      <div className={styles['reference__preview-row']}>
        <Button size="compact" variant="secondary" onClick={() => setLastAction(t('demo.compact'))}>
          {t('demo.compact')}
        </Button>
        <Button disabled onClick={() => setLastAction(t('demo.disabled'))}>
          {t('demo.disabled')}
        </Button>
      </div>
      {lastAction && (
        <p className={styles['reference__preview-note-text']} role="status">
          {t('demo.clicked')}: {lastAction}
        </p>
      )}
    </div>
  );
}

function TextInputPreview({ t }: PreviewProps) {
  const [value, setValue] = useState(t('settings.albumDefault'));
  return (
    <div className={styles['reference__preview-stack']}>
      <FormField label={t('reference.inputLabel')} hint={t('reference.inputHint')}>
        <TextInput
          name="albumName"
          placeholder={t('reference.inputPlaceholder')}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </FormField>
      <p className={styles['reference__preview-note-text']} role="status">
        {value}
      </p>
    </div>
  );
}

function TextAreaPreview({ t }: PreviewProps) {
  const [notes, setNotes] = useState('A few details for the trip.');
  return (
    <div className={styles['reference__preview-stack']}>
      <FormField label={t('reference.textareaLabel')} hint={t('reference.textareaHint')}>
        <TextArea
          name="notes"
          placeholder={t('reference.textareaPlaceholder')}
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </FormField>
      <p className={styles['reference__preview-note-text']} role="status">
        {notes}
      </p>
    </div>
  );
}

function FormFieldPreview({ t }: PreviewProps) {
  const [value, setValue] = useState('');
  const [showError, setShowError] = useState(false);
  const error = showError && !value.trim() ? t('create.error') : undefined;
  return (
    <div className={styles['reference__preview-stack']}>
      <FormField
        label={t('create.name')}
        hint={t('create.nameHint')}
        error={error}
      >
        <TextInput
          name="albumTitle"
          placeholder={t('create.namePlaceholder')}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </FormField>
      <div className={styles['reference__preview-row']}>
        <Button
          size="compact"
          variant="secondary"
          onClick={() => setShowError((prev) => !prev)}
        >
          {t('reference.toggleError')}
        </Button>
      </div>
    </div>
  );
}

function SwitchPreview({ t }: PreviewProps) {
  const [checked, setChecked] = useState(true);
  return (
    <div className={styles['reference__preview-stack']}>
      <Switch
        label={t('settings.backup')}
        checked={checked}
        onChange={setChecked}
      />
      <p className={styles['reference__preview-note-text']} role="status">
        {checked ? t('settings.active') : t('demo.disabled')}
      </p>
    </div>
  );
}

function SegmentedPreview({ t }: PreviewProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'locked'>('all');
  return (
    <div className={styles['reference__preview-stack']}>
      <Segmented
        label={t('settings.filter')}
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: t('settings.all') },
          { value: 'active', label: t('settings.active') },
          { value: 'locked', label: t('demo.disabled'), disabled: true },
        ]}
      />
      <p className={styles['reference__preview-note-text']} role="status">
        {filter === 'all' ? t('settings.all') : t('settings.active')}
      </p>
    </div>
  );
}

function SelectPreview({ t }: PreviewProps) {
  const [tone, setTone] = useState('warm');
  const tones = [
    { value: 'warm', label: t('tone.warm'), textValue: t('tone.warm'), swatch: 'var(--accent)' },
    { value: 'ocean', label: t('tone.ocean'), textValue: t('tone.ocean'), swatch: 'var(--success)' },
    { value: 'forest', label: t('tone.forest'), textValue: t('tone.forest'), swatch: 'var(--danger)' },
    { value: 'violet', label: t('tone.violet'), textValue: t('tone.violet'), swatch: 'var(--accent-glow)' },
    { value: 'citrus', label: t('tone.citrus'), textValue: t('tone.citrus'), swatch: 'var(--text-dim)' },
  ];
  const current = tones.find((item) => item.value === tone)?.label ?? '';
  return (
    <div className={styles['reference__preview-stack']}>
      <Select
        label={t('settings.tone')}
        value={tone}
        onChange={(event) => setTone(event.target.value)}
        options={tones.map((item) => ({
          value: item.value,
          label: item.label,
          textValue: item.textValue,
          leading: (
            <span
              className={styles['reference__swatch']}
              style={{ background: item.swatch }}
              aria-hidden="true"
            />
          ),
        }))}
      />
      <Select
        label={`${t('settings.tone')} (${t('demo.disabled')})`}
        value="warm"
        disabled
        options={tones.map((item) => ({
          value: item.value,
          label: item.label,
          textValue: item.textValue,
        }))}
      />
      <p className={styles['reference__preview-note-text']} role="status">
        {t('settings.toneCurrent')}: {current}
      </p>
    </div>
  );
}

function CheckboxPreview({ t }: PreviewProps) {
  const [checked, setChecked] = useState(false);
  return (
    <div className={styles['reference__preview-stack']}>
      <Checkbox
        label={t('create.originals')}
        checked={checked}
        onChange={setChecked}
      />
      <p className={styles['reference__preview-note-text']} role="status">
        {checked ? t('settings.active') : t('demo.disabled')}
      </p>
    </div>
  );
}

function RadioGroupPreview({ t }: PreviewProps) {
  const [visibility, setVisibility] = useState<'private' | 'shared'>('private');
  return (
    <div className={styles['reference__preview-stack']}>
      <RadioGroup
        label={t('create.visibility')}
        value={visibility}
        onChange={setVisibility}
        options={[
          { value: 'private', label: t('create.private') },
          { value: 'shared', label: t('create.shared') },
        ]}
      />
      <p className={styles['reference__preview-note-text']} role="status">
        {visibility === 'private' ? t('create.private') : t('create.shared')}
      </p>
    </div>
  );
}

function ChipPreview({ t }: PreviewProps) {
  const tags = [
    { id: 'favorites', label: t('library.tagFavorites') },
    { id: 'recent', label: t('library.tagRecent') },
    { id: 'hidden', label: t('library.tagHidden') },
  ];
  const [selected, setSelected] = useState<string[]>(['favorites']);
  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  return (
    <div className={styles['reference__preview-stack']}>
      <div className={styles['reference__preview-row']}>
        {tags.map((tag) => (
          <Chip
            key={tag.id}
            selected={selected.includes(tag.id)}
            onClick={() => toggle(tag.id)}
          >
            {tag.label}
          </Chip>
        ))}
      </div>
      <p className={styles['reference__preview-note-text']} role="status">
        {t('library.selected')}: {selected.length}
      </p>
    </div>
  );
}

function StepperPreview({ t }: PreviewProps) {
  const [copies, setCopies] = useState(2);
  return (
    <div className={styles['reference__preview-stack']}>
      <Stepper
        label={t('create.copies')}
        min={1}
        max={5}
        value={copies}
        onChange={setCopies}
      />
      <p className={styles['reference__preview-note-text']} role="status">
        {t('create.copies')}: {copies}
      </p>
    </div>
  );
}

function SliderRowPreview({ t }: PreviewProps) {
  const [quality, setQuality] = useState(80);
  return (
    <SliderRow
      label={t('settings.quality')}
      min={40}
      max={100}
      step={10}
      value={quality}
      fmt={(value) => `${value}%`}
      onChange={setQuality}
    />
  );
}

function TabBarPreview({ t }: PreviewProps) {
  const [tab, setTab] = useState<'albums' | 'shared' | 'archive'>('albums');
  const labels = {
    albums: t('library.tabAlbums'),
    shared: t('library.tabShared'),
    archive: t('library.tabArchive'),
  };
  return (
    <div className={styles['reference__preview-stack']}>
      <TabBar
        variant="inline"
        label={t('library.tabsLabel')}
        value={tab}
        onChange={setTab}
        items={[
          { value: 'albums', label: labels.albums, badge: '3' },
          { value: 'shared', label: labels.shared },
          { value: 'archive', label: labels.archive },
        ]}
      />
      <p className={styles['reference__preview-note-text']} role="status">
        {labels[tab]}
      </p>
    </div>
  );
}

function ListPreview({ t }: PreviewProps) {
  const [selectedId, setSelectedId] = useState('travel');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const toggleExpanded = (id: string) =>
    setExpandedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  return (
    <div className={styles['reference__preview-stack']}>
      <List
        label={t('library.listLabel')}
        selectedId={selectedId}
        expandedIds={expandedIds}
        onSelect={setSelectedId}
        onToggleExpanded={toggleExpanded}
        items={[
          {
            id: 'travel',
            title: t('library.albumTravel'),
            subtitle: `12 ${t('library.photos')}`,
            expandedContent: <p>{t('library.detailsBody')}</p>,
          },
          {
            id: 'family',
            title: t('library.albumFamily'),
            subtitle: `8 ${t('library.photos')}`,
          },
          {
            id: 'street',
            title: t('library.albumStreet'),
            subtitle: `5 ${t('library.photos')}`,
          },
        ]}
      />
      <p className={styles['reference__preview-note-text']} role="status">
        {t('library.selected')}: {selectedId}
      </p>
    </div>
  );
}

function DisclosurePreview({ t }: PreviewProps) {
  return (
    <Disclosure title={t('library.details')}>
      <p>{t('library.detailsBody')}</p>
    </Disclosure>
  );
}

function BannerPreview({ t }: PreviewProps) {
  const [tone, setTone] = useState<BannerTone>('info');
  const [dismissed, setDismissed] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  return (
    <div className={styles['reference__preview-stack']}>
      <Segmented
        label={t('reference.bannerTone')}
        value={tone}
        onChange={(next) => {
          setTone(next);
          setDismissed(false);
        }}
        options={[
          { value: 'info', label: t('reference.toneInfo') },
          { value: 'success', label: t('reference.toneSuccess') },
          { value: 'danger', label: t('reference.toneDanger') },
        ]}
      />
      {!dismissed ? (
        <Banner
          tone={tone}
          message={tone === 'danger' ? t('reference.dangerBanner') : t('progress.banner')}
          actionLabel={t('progress.bannerAction')}
          dismissLabel={t('reference.dismiss')}
          onAction={() => setOutcome(t('progress.bannerAction'))}
          onDismiss={() => {
            setDismissed(true);
            setOutcome(t('reference.dismiss'));
          }}
        />
      ) : (
        <div className={styles['reference__preview-row']}>
          <Button size="compact" variant="secondary" onClick={() => setDismissed(false)}>
            {t('reference.restoreBanner')}
          </Button>
        </div>
      )}
      {outcome && (
        <p className={styles['reference__preview-note-text']} role="status">
          {t('reference.outcome')}: {outcome}
        </p>
      )}
    </div>
  );
}

function ToastPreview({ t }: PreviewProps) {
  const [visible, setVisible] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  return (
    <div className={styles['reference__preview-stack']}>
      <div className={styles['reference__preview-row']}>
        <Button
          variant="primary"
          onClick={() => {
            setOutcome(null);
            setVisible(true);
          }}
        >
          {t('progress.showToast')}
        </Button>
      </div>
      {outcome && (
        <p className={styles['reference__preview-note-text']} role="status">
          {outcome}
        </p>
      )}
      <Toast
        tone="success"
        message={t('progress.toast')}
        visible={visible}
        actionLabel={t('progress.undo')}
        dismissLabel={t('reference.dismiss')}
        onAction={() => {
          setVisible(false);
          setOutcome(t('reference.undone'));
        }}
        onDismiss={() => setVisible(false)}
      />
    </div>
  );
}

function SheetPreview({ t }: PreviewProps) {
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  return (
    <div className={styles['reference__preview-stack']}>
      <div className={styles['reference__preview-row']}>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          {t('demo.openSheet')}
        </Button>
      </div>
      {outcome && (
        <p className={styles['reference__preview-note-text']} role="status">
          {t('reference.outcome')}: {outcome}
        </p>
      )}
      <Sheet
        open={open}
        onClose={() => {
          setOpen(false);
          setOutcome(t('progress.close'));
        }}
        title={t('intro.title')}
        closeLabel={t('progress.close')}
      >
        <p>{t('intro.body')}</p>
        <Button
          onClick={() => {
            setOpen(false);
            setOutcome(t('intro.gotIt'));
          }}
        >
          {t('intro.gotIt')}
        </Button>
      </Sheet>
    </div>
  );
}

function ActionSheetPreview({ t }: PreviewProps) {
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  return (
    <div className={styles['reference__preview-stack']}>
      <div className={styles['reference__preview-row']}>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          {t('progress.actionSheet')}
        </Button>
      </div>
      {outcome && (
        <p className={styles['reference__preview-note-text']} role="status">
          {t('reference.outcome')}: {outcome}
        </p>
      )}
      <ActionSheet
        open={open}
        onClose={() => setOpen(false)}
        title={t('progress.actionSheet')}
        cancelLabel={t('confirm.cancel')}
        actions={[
          {
            label: t('progress.action1'),
            onSelect: () => setOutcome(t('progress.action1')),
          },
          {
            label: t('progress.action2'),
            destructive: true,
            onSelect: () => setOutcome(t('progress.action2')),
          },
        ]}
      />
    </div>
  );
}

function AlertDialogPreview({ t }: PreviewProps) {
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  return (
    <div className={styles['reference__preview-stack']}>
      <div className={styles['reference__preview-row']}>
        <Button variant="destructive" onClick={() => setOpen(true)}>
          {t('demo.openAlert')}
        </Button>
      </div>
      {outcome && (
        <p className={styles['reference__preview-note-text']} role="status">
          {t('reference.outcome')}: {outcome}
        </p>
      )}
      <AlertDialog
        open={open}
        onClose={() => {
          setOpen(false);
          setOutcome((prev) => prev ?? t('confirm.cancel'));
        }}
        title={t('confirm.title')}
        message={t('confirm.body')}
        cancelLabel={t('confirm.cancel')}
        confirmLabel={t('confirm.confirm')}
        destructive
        onConfirm={() => setOutcome(t('confirm.confirm'))}
      />
    </div>
  );
}

function PopoverPreview({ t }: PreviewProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles['reference__preview-anchor']}>
      <Button variant="secondary" onClick={() => setOpen((prev) => !prev)}>
        {t('demo.openPopover')}
      </Button>
      <Popover
        open={open}
        onClose={() => setOpen(false)}
        label={t('progress.popover')}
      >
        <p>{t('progress.popoverBody')}</p>
      </Popover>
    </div>
  );
}

function DockNavigationPreview({ t }: PreviewProps) {
  const items = [
    { id: 'albums', label: t('library.tabAlbums') },
    { id: 'shared', label: t('library.tabShared') },
    { id: 'archive', label: t('library.tabArchive') },
    { id: 'details', label: t('library.details') },
  ];
  const [activeId, setActiveId] = useState('albums');
  const [collapsed, setCollapsed] = useState(false);
  const activeLabel = items.find((item) => item.id === activeId)?.label ?? activeId;
  return (
    <div className={styles['reference__preview-stack']}>
      <p className={styles['reference__preview-note-text']}>{t('reference.dockHint')}</p>
      <p className={styles['reference__preview-note-text']} role="status">
        {t('library.selected')}: {activeLabel}
      </p>
      <DockNavigation
        items={items}
        activeId={activeId}
        onSelect={(id) => setActiveId(id)}
        label={t('library.tabsLabel')}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        collapseLabel={t('reference.collapseDock')}
        expandLabel={t('reference.expandDock')}
      />
    </div>
  );
}

function useSamplePhotos(t: Translate): PhotoItem[] {
  return [
    {
      id: 'mountains',
      alt: t('photo.mountains'),
      emoji: '⛰️',
      style: { background: 'var(--bg-elevated-2)' },
    },
    {
      id: 'ocean',
      alt: t('photo.ocean'),
      emoji: '🌊',
      style: { background: 'var(--accent-soft)' },
    },
    {
      id: 'forest',
      alt: t('photo.forest'),
      emoji: '🌲',
      style: { background: 'var(--success-soft)' },
    },
    {
      id: 'city',
      alt: t('photo.city'),
      emoji: '🌃',
      style: { background: 'var(--danger-soft)' },
    },
  ];
}

function PhotoGridPreview({ t }: PreviewProps) {
  const photos = useSamplePhotos(t);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [opened, setOpened] = useState<string | null>(null);

  const toggle = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  return (
    <div className={styles['reference__preview-stack']}>
      <div className={styles['reference__preview-row']}>
        <Button
          size="compact"
          variant={selectionMode ? 'primary' : 'secondary'}
          onClick={() => setSelectionMode((prev) => !prev)}
        >
          {selectionMode ? t('gallery.done') : t('gallery.select')}
        </Button>
        {selectedIds.length > 0 && (
          <Button
            size="compact"
            variant="plain"
            onClick={() => setSelectedIds([])}
          >
            {t('gallery.clear')}
          </Button>
        )}
      </div>
      <PhotoGrid
        items={photos}
        label={t('gallery.gridLabel')}
        selectionMode={selectionMode}
        selectedIds={selectedIds}
        onToggle={toggle}
        onOpen={(index) => setOpened(photos[index]?.alt ?? null)}
      />
      <p className={styles['reference__preview-note-text']} role="status">
        {t('gallery.selectedCount')}: {selectedIds.length}
        {opened ? ` · ${opened}` : ''}
      </p>
    </div>
  );
}

function CarouselPreview({ t }: PreviewProps) {
  const photos = useSamplePhotos(t);
  const [index, setIndex] = useState(0);
  return (
    <div className={styles['reference__preview-stack']}>
      <Carousel
        items={photos}
        index={index}
        onIndexChange={setIndex}
        label={t('gallery.carouselLabel')}
      />
      <p className={styles['reference__preview-note-text']} role="status">
        {index + 1} / {photos.length}: {photos[index]?.alt}
      </p>
    </div>
  );
}

const REFERENCE_PREVIEWS: Record<string, ComponentType<PreviewProps>> = {
  Button: ButtonPreview,
  TextInput: TextInputPreview,
  TextArea: TextAreaPreview,
  FormField: FormFieldPreview,
  Switch: SwitchPreview,
  Segmented: SegmentedPreview,
  Select: SelectPreview,
  Checkbox: CheckboxPreview,
  RadioGroup: RadioGroupPreview,
  Chip: ChipPreview,
  Stepper: StepperPreview,
  SliderRow: SliderRowPreview,
  TabBar: TabBarPreview,
  List: ListPreview,
  Disclosure: DisclosurePreview,
  Banner: BannerPreview,
  Toast: ToastPreview,
  Sheet: SheetPreview,
  ActionSheet: ActionSheetPreview,
  AlertDialog: AlertDialogPreview,
  Popover: PopoverPreview,
  DockNavigation: DockNavigationPreview,
  PhotoGrid: PhotoGridPreview,
  Carousel: CarouselPreview,
};

export function hasReferencePreview(name: string): boolean {
  return name in REFERENCE_PREVIEWS;
}

export function ReferencePreview({ name, t }: { name: string; t: Translate }) {
  const Preview = REFERENCE_PREVIEWS[name];
  return Preview ? <Preview t={t} /> : null;
}
