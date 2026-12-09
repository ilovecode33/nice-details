import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Banner,
  Breadcrumb,
  Button,
  Disclosure,
  DockNavigation,
  List,
  Segmented,
  TabBar,
  Toast,
} from "@ilovecode33/ui";
import styles from "../ComponentReference.module.css";
import type { Translate } from "../i18n";

type PreviewProps = { t: Translate };

type BannerTone = "info" | "success" | "danger";

export function BreadcrumbPreview({ t }: PreviewProps) {
  const [depth, setDepth] = useState<1 | 2 | 3>(3);
  const trail = [
    { id: "root", label: t("library.breadcrumbRoot"), onClick: () => setDepth(1) },
    { id: "albums", label: t("library.tabAlbums"), onClick: () => setDepth(2) },
    { id: "travel", label: t("library.albumTravel") },
  ].slice(0, depth);

  return (
    <div className={styles["reference__preview-stack"]}>
      <Breadcrumb label={t("library.breadcrumbLabel")} items={trail} />
      <div className={styles["reference__preview-row"]}>
        {depth < 3 && (
          <Button variant="secondary" size="compact" onClick={() => setDepth(3)}>
            {t("library.albumTravel")}
          </Button>
        )}
        <p className={styles["reference__preview-note-text"]} role="status">
          {trail[trail.length - 1]?.label}
        </p>
      </div>
    </div>
  );
}

export function TabBarPreview({ t }: PreviewProps) {
  const [tab, setTab] = useState<"albums" | "shared" | "archive">("albums");
  const labels = {
    albums: t("library.tabAlbums"),
    shared: t("library.tabShared"),
    archive: t("library.tabArchive"),
  };
  return (
    <div className={styles["reference__preview-stack"]}>
      <TabBar
        variant="inline"
        label={t("library.tabsLabel")}
        value={tab}
        onChange={setTab}
        items={[
          { value: "albums", label: labels.albums, badge: "3" },
          { value: "shared", label: labels.shared },
          { value: "archive", label: labels.archive },
        ]}
      />
      <p className={styles["reference__preview-note-text"]} role="status">
        {labels[tab]}
      </p>
    </div>
  );
}

export function ListPreview({ t }: PreviewProps) {
  const [selectedId, setSelectedId] = useState("travel");
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const toggleExpanded = (id: string) =>
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );

  return (
    <div className={styles["reference__preview-stack"]}>
      <List
        label={t("library.listLabel")}
        selectedId={selectedId}
        expandedIds={expandedIds}
        onSelect={setSelectedId}
        onToggleExpanded={toggleExpanded}
        items={[
          {
            id: "travel",
            title: t("library.albumTravel"),
            subtitle: `12 ${t("library.photos")}`,
            expandedContent: <p>{t("library.detailsBody")}</p>,
          },
          { id: "family", title: t("library.albumFamily"), subtitle: `8 ${t("library.photos")}` },
          { id: "street", title: t("library.albumStreet"), subtitle: `5 ${t("library.photos")}` },
        ]}
      />
      <p className={styles["reference__preview-note-text"]} role="status">
        {t("library.selected")}: {selectedId}
      </p>
    </div>
  );
}

export function DisclosurePreview({ t }: PreviewProps) {
  return (
    <Disclosure title={t("library.details")}>
      <p>{t("library.detailsBody")}</p>
    </Disclosure>
  );
}

export function BannerPreview({ t }: PreviewProps) {
  const [tone, setTone] = useState<BannerTone>("info");
  const [dismissed, setDismissed] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  return (
    <div className={styles["reference__preview-stack"]}>
      <Segmented
        label={t("reference.bannerTone")}
        value={tone}
        onChange={(next) => {
          setTone(next);
          setDismissed(false);
        }}
        options={[
          { value: "info", label: t("reference.toneInfo") },
          { value: "success", label: t("reference.toneSuccess") },
          { value: "danger", label: t("reference.toneDanger") },
        ]}
      />
      {!dismissed ? (
        <Banner
          tone={tone}
          message={tone === "danger" ? t("reference.dangerBanner") : t("progress.banner")}
          actionLabel={t("progress.bannerAction")}
          dismissLabel={t("reference.dismiss")}
          onAction={() => setOutcome(t("progress.bannerAction"))}
          onDismiss={() => {
            setDismissed(true);
            setOutcome(t("reference.dismiss"));
          }}
        />
      ) : (
        <div className={styles["reference__preview-row"]}>
          <Button size="compact" variant="secondary" onClick={() => setDismissed(false)}>
            {t("reference.restoreBanner")}
          </Button>
        </div>
      )}
      {outcome && (
        <p className={styles["reference__preview-note-text"]} role="status">
          {t("reference.outcome")}: {outcome}
        </p>
      )}
    </div>
  );
}

export function ToastPreview({ t }: PreviewProps) {
  const [visible, setVisible] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  return (
    <div className={styles["reference__preview-stack"]}>
      <div className={styles["reference__preview-row"]}>
        <Button
          variant="primary"
          onClick={() => {
            setOutcome(null);
            setVisible(true);
          }}
        >
          {t("progress.showToast")}
        </Button>
      </div>
      {outcome && (
        <p className={styles["reference__preview-note-text"]} role="status">
          {outcome}
        </p>
      )}
      <Toast
        tone="success"
        message={t("progress.toast")}
        visible={visible}
        actionLabel={t("progress.undo")}
        dismissLabel={t("reference.dismiss")}
        onAction={() => {
          setVisible(false);
          setOutcome(t("reference.undone"));
        }}
        onDismiss={() => setVisible(false)}
      />
    </div>
  );
}

export function DockNavigationPreview({ t }: PreviewProps) {
  const items = [
    { id: "albums", label: t("library.tabAlbums") },
    { id: "shared", label: t("library.tabShared") },
    { id: "archive", label: t("library.tabArchive") },
    { id: "details", label: t("library.details") },
  ];
  const [activeId, setActiveId] = useState("albums");
  const [collapsed, setCollapsed] = useState(false);
  const activeLabel = items.find((item) => item.id === activeId)?.label ?? activeId;
  return (
    <div className={styles["reference__preview-stack"]}>
      <p className={styles["reference__preview-note-text"]}>{t("reference.dockHint")}</p>
      <p className={styles["reference__preview-note-text"]} role="status">
        {t("library.selected")}: {activeLabel}
      </p>
      {typeof document !== "undefined" &&
        createPortal(
          <div className={styles["reference__dock-pointer"]} aria-hidden="true">
            <svg viewBox="0 0 36 44" width="36" height="44" fill="none">
              <path
                d="M18 4 C18 16, 18 24, 18 38"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="4 4"
              />
              <path
                d="M10 30 L18 39 L26 30"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>,
          document.body,
        )}
      <DockNavigation
        items={items}
        activeId={activeId}
        onSelect={(id) => setActiveId(id)}
        label={t("library.tabsLabel")}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        collapseLabel={t("reference.collapseDock")}
        expandLabel={t("reference.expandDock")}
      />
    </div>
  );
}
