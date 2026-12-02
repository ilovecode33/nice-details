import { useEffect, useState, type RefObject } from "react";
import { Button, useLocale } from "@ilovecode33/ui";
import type { DockNavigationHandle } from "@ilovecode33/ui-types";
import { ButtonAndDisplayCards } from "./details/ButtonAndDisplayCards";
import { FormsAndNavigationCards } from "./details/FormsAndNavigationCards";
import { MediaAndWallCards } from "./details/MediaAndWallCards";
import { OverlaysAndFeedbackCards } from "./details/OverlaysAndFeedbackCards";
import { SelectionCard } from "./details/SelectionCard";
import { Section } from "./details/shared";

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

export function ComponentDetails({
  onOpenIntro,
  onOpenReference,
  dockRef,
  dockCollapsed,
  onReady,
}: ComponentDetailsProps) {
  const { t } = useLocale();
  const [quality, setQuality] = useState(75);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <Section id="details" title={t("details.title")} subtitle={t("details.subtitle")}>
      <div data-ui="stack stack--lg">
        <div data-ui="row">
          <Button variant="secondary" onClick={() => onOpenReference("TextInput")}>
            {t("reference.title")}
          </Button>
        </div>
        <ButtonAndDisplayCards t={t} />
        <SelectionCard t={t} quality={quality} onQualityChange={setQuality} />
        <FormsAndNavigationCards t={t} />
        <OverlaysAndFeedbackCards
          t={t}
          quality={quality}
          onOpenIntro={onOpenIntro}
          dockRef={dockRef}
          dockCollapsed={dockCollapsed}
        />
        <MediaAndWallCards t={t} />
      </div>
    </Section>
  );
}
