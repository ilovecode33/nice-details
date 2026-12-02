import { useReducer, useState } from "react";
import { selectionModeReducer } from "@ilovecode33/ui-core";
import {
  AspectImage,
  Avatar,
  Button,
  Card,
  Carousel,
  PhotoGrid,
  PhotoViewer,
  Thumbnail,
} from "@ilovecode33/ui";
import { group } from "../component-groups";
import { LazyPhotoWallDemo } from "../lazy-photo-wall";
import { buildPhotoItems, type Translate } from "./shared";

export function MediaAndWallCards({ t }: { t: Translate }) {
  const [selection, dispatchSelection] = useReducer(selectionModeReducer, {
    active: false,
    selectedIds: [] as string[],
  });
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const photoItems = buildPhotoItems(t);

  return (
    <>
      <Card id="group-media" title={t(group("media").title)} subtitle={t(group("media").subtitle)}>
        <div data-ui="stack stack--md">
          <div data-ui="row">
            <span id="component-avatar" className="component-anchor" aria-hidden="true" />
            <Avatar name="Ada Lovelace" />
            <Avatar name="Grace Hopper" size="small" />
            <span id="component-thumbnail" className="component-anchor" aria-hidden="true" />
            <Thumbnail emoji="🌅" />
            <Button
              variant="secondary"
              onClick={() => dispatchSelection({ type: selection.active ? "exit" : "enter" })}
            >
              {selection.active ? t("gallery.done") : t("gallery.select")}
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
            label={t("gallery.gridLabel")}
            selectionMode={selection.active}
            selectedIds={selection.selectedIds}
            onToggle={(id) => dispatchSelection({ type: "toggle", id })}
            onOpen={setViewerIndex}
          />
          {selection.active && (
            <p data-ui="muted">
              {t("gallery.selectedCount")}: {selection.selectedIds.length}
            </p>
          )}
          <span id="component-photoviewer" className="component-anchor" aria-hidden="true" />
          <span id="component-carousel" className="component-anchor" aria-hidden="true" />
          <Carousel
            items={photoItems.slice(0, 3)}
            label={t("gallery.carouselLabel")}
            index={carouselIndex}
            onIndexChange={setCarouselIndex}
          />
        </div>
      </Card>

      <Card
        id="group-photoWall"
        title={t(group("photoWall").title)}
        subtitle={t(group("photoWall").subtitle)}
      >
        <div data-ui="stack stack--md">
          <span id="component-photowall" className="component-anchor" aria-hidden="true" />
          <span id="component-virtuallight" className="component-anchor" aria-hidden="true" />
          <LazyPhotoWallDemo />
        </div>
      </Card>

      {viewerIndex !== null && (
        <PhotoViewer
          items={photoItems}
          index={viewerIndex}
          onIndexChange={setViewerIndex}
          onClose={() => setViewerIndex(null)}
          title={t("gallery.viewerLabel")}
        />
      )}
    </>
  );
}
