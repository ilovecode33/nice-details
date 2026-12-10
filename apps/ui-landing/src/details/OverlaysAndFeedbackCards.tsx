import { useState, type RefObject } from "react";
import {
  ActionSheet,
  ActivityIndicator,
  AlertDialog,
  Banner,
  Button,
  Card,
  Deformable,
  FloatingBar,
  GlassSurface,
  Popover,
  ProgressBar,
  Skeleton,
  Toast,
  Watermark,
} from "@ilovecode33/ui";
import type { DockNavigationHandle } from "@ilovecode33/ui-types";
import { group } from "../component-groups";
import type { Translate } from "./shared";

export function OverlaysAndFeedbackCards({
  t,
  quality,
  onOpenIntro,
  dockRef,
  dockCollapsed,
}: {
  t: Translate;
  quality: number;
  onOpenIntro: () => void;
  dockRef: RefObject<DockNavigationHandle | null>;
  dockCollapsed: boolean;
}) {
  const [floatingBarOpen, setFloatingBarOpen] = useState(false);
  const [actionOpen, setActionOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(true);

  return (
    <>
      <Card
        id="group-overlays"
        title={t(group("overlays").title)}
        subtitle={t(group("overlays").subtitle)}
      >
        <div data-ui="row">
          <span id="component-sheet" className="component-anchor" aria-hidden="true" />
          <Button variant="secondary" onClick={onOpenIntro}>
            {t("demo.openSheet")}
          </Button>
          <span id="component-actionsheet" className="component-anchor" aria-hidden="true" />
          <Button variant="secondary" onClick={() => setActionOpen(true)}>
            {t("demo.openActionSheet")}
          </Button>
          <span id="component-alertdialog" className="component-anchor" aria-hidden="true" />
          <Button variant="destructive" onClick={() => setAlertOpen(true)}>
            {t("demo.openAlert")}
          </Button>
          <div style={{ position: "relative" }}>
            <span id="component-popover" className="component-anchor" aria-hidden="true" />
            <Button
              variant="plain"
              aria-expanded={popoverOpen}
              onClick={() => setPopoverOpen((open) => !open)}
            >
              {t("demo.openPopover")}
            </Button>
            {popoverOpen && (
              <Popover open label={t("progress.popover")} onClose={() => setPopoverOpen(false)}>
                <p data-ui="muted">{t("progress.popoverBody")}</p>
              </Popover>
            )}
          </div>
        </div>
      </Card>

      <Card
        id="group-feedback"
        title={t(group("feedback").title)}
        subtitle={t(group("feedback").subtitle)}
      >
        <div data-ui="stack stack--md">
          <span id="component-banner" className="component-anchor" aria-hidden="true" />
          {bannerVisible && (
            <Banner
              tone="info"
              message={t("progress.banner")}
              onDismiss={() => setBannerVisible(false)}
            />
          )}
          <div data-ui="row">
            <span
              id="component-activityindicator"
              className="component-anchor"
              aria-hidden="true"
            />
            <ActivityIndicator label={t("progress.loading")} />
            <span data-ui="muted">{t("progress.loading")}</span>
          </div>
          <span id="component-progressbar" className="component-anchor" aria-hidden="true" />
          <ProgressBar value={quality} label={t("progress.loading")} />
          <span id="component-skeleton" className="component-anchor" aria-hidden="true" />
          <div data-ui="stack stack--sm">
            <Skeleton width="70%" />
            <Skeleton height="12px" />
          </div>
          <span id="component-toast" className="component-anchor" aria-hidden="true" />
          <Button variant="secondary" onClick={() => setToastVisible(true)}>
            {t("demo.showToast")}
          </Button>
        </div>
      </Card>

      <Card
        id="group-floating"
        title={t(group("floating").title)}
        subtitle={t(group("floating").subtitle)}
      >
        <div data-ui="stack stack--md">
          <span id="component-glasssurface" className="component-anchor" aria-hidden="true" />
          <GlassSurface elevation="raised" className="landing__glass-sample" deform>
            {t("floating.demoBody")}
          </GlassSurface>
          <span id="component-deformable" className="component-anchor" aria-hidden="true" />
          <div data-ui="row">
            <Deformable axis="x" className="landing__deform-chip">
              {t("deform.axisX")}
            </Deformable>
            <Deformable axis="y" className="landing__deform-chip">
              {t("deform.axisY")}
            </Deformable>
            <Deformable axis="both" className="landing__deform-chip">
              {t("deform.axisBoth")}
            </Deformable>
          </div>
          <span id="component-floatingbar" className="component-anchor" aria-hidden="true" />
          <Button variant="secondary" onClick={() => setFloatingBarOpen((prev) => !prev)}>
            {floatingBarOpen ? t("floating.hideBar") : t("floating.showBar")}
          </Button>
          <FloatingBar
            position="top"
            label={t("floating.demoBar")}
            collapsible
            collapsed={!floatingBarOpen}
            onCollapsedChange={setFloatingBarOpen}
            collapseLabel={t("floating.collapse")}
            expandLabel={t("floating.expand")}
          >
            <Button variant="secondary" size="compact">
              {t("progress.action1")}
            </Button>
            <Button variant="primary" size="compact">
              {t("gallery.done")}
            </Button>
          </FloatingBar>
          <span id="component-docknavigation" className="component-anchor" aria-hidden="true" />
          <Button variant="secondary" onClick={() => dockRef.current?.toggle()}>
            {dockCollapsed ? t("floating.openDemo") : t("floating.hideDemo")}
          </Button>
          <span id="component-watermark" className="component-anchor" aria-hidden="true" />
          <GlassSurface
            elevation="raised"
            className="landing__glass-sample"
            style={{ position: "relative", overflow: "hidden", minHeight: "120px" }}
          >
            <Watermark text={t("watermark.demoText")} badge={t("watermark.demoBadge")} rows={2} />
            {t("watermark.demoBody")}
          </GlassSurface>
        </div>
      </Card>

      <AlertDialog
        open={alertOpen}
        onClose={() => setAlertOpen(false)}
        title={t("confirm.title")}
        message={t("confirm.body")}
        cancelLabel={t("confirm.cancel")}
        confirmLabel={t("confirm.confirm")}
        destructive
        onConfirm={() => setAlertOpen(false)}
      />

      <Toast
        tone="success"
        message={t("progress.toast")}
        visible={toastVisible}
        actionLabel={t("progress.undo")}
        onAction={() => setToastVisible(false)}
        onDismiss={() => setToastVisible(false)}
      />

      <ActionSheet
        open={actionOpen}
        onClose={() => setActionOpen(false)}
        title={t("progress.actionSheet")}
        actions={[
          { label: t("progress.action1"), onSelect: () => undefined },
          { label: t("progress.action2"), onSelect: () => undefined, destructive: true },
        ]}
      />
    </>
  );
}
