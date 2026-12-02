import { useRef, type CSSProperties } from "react";
import { PhotoWall } from "@ilovecode33/photo-wall";
import { Button, Segmented, SliderRow, useLocale } from "@ilovecode33/ui";
import { clamp, DEMO_PHOTOS, lightToStageX, STAGE_ASPECT } from "./photoWall/scene";
import { usePhotoWallControls } from "./photoWall/usePhotoWallControls";

/**
 * The real Photo Wall renderer with a few lights layered on top. Frames are
 * generated and panned by the library, so the demo uses exactly the same
 * rails, mat, wood grain, lighting and shadows as the fullscreen display.
 */
export function PhotoWallDemo() {
  const { t } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const {
    lights,
    selectedLightId,
    setSelectedLightId,
    selectedLight,
    params,
    setParams,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onKeyDown,
    updateSelectedLight,
    reset,
  } = usePhotoWallControls(stageRef);

  return (
    <div className="pw-demo">
      <p className="pw-demo__hint" id="pw-demo-hint">
        {t("photoWall.hint")}
      </p>

      <div
        className="pw-demo__stage"
        ref={stageRef}
        style={{ aspectRatio: STAGE_ASPECT } as CSSProperties}
      >
        <PhotoWall
          images={DEMO_PHOTOS}
          params={params}
          seed={7}
          lights={lights}
          speed={2}
          playing
        />

        {lights.map((item, index) => {
          const color = item.glowColor ?? "255, 250, 236";
          return (
            <button
              key={item.id}
              type="button"
              className={`pw-demo__handle pw-demo__light ${item.id === selectedLight.id ? "is-selected" : ""}`}
              style={
                {
                  left: `${clamp(lightToStageX(item.x), 2, 98)}%`,
                  top: `${item.y}%`,
                  "--pw-light-color": color,
                } as CSSProperties
              }
              aria-label={`${t("photoWall.lightHandle")} ${index + 1}`}
              aria-describedby="pw-demo-hint"
              onPointerDown={onPointerDown(item.id)}
              onPointerMove={onPointerMove(item.id)}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onKeyDown={onKeyDown(item.id)}
            >
              <span className="pw-demo__light-core" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <div className="pw-demo__controls">
        <Segmented
          label={t("photoWall.selectedLight")}
          value={selectedLightId}
          onChange={setSelectedLightId}
          options={lights.map((item, index) => ({
            value: item.id,
            label: `${t("photoWall.light")} ${index + 1}`,
          }))}
        />
        <SliderRow
          label={t("photoWall.frameDepth")}
          min={8}
          max={120}
          step={4}
          value={params.zMax}
          fmt={(value) => `${value}px`}
          onChange={(zMax) => setParams((current) => ({ ...current, zMax }))}
        />
        <SliderRow
          label={t("photoWall.lightHeight")}
          min={200}
          max={1200}
          step={50}
          value={selectedLight.z}
          fmt={(value) => `${value}px`}
          onChange={(z) => updateSelectedLight({ z })}
        />
        <SliderRow
          label={t("photoWall.lightSize")}
          min={12}
          max={96}
          step={4}
          value={selectedLight.radius}
          fmt={(value) => `${value}cqw`}
          onChange={(radius) => updateSelectedLight({ radius })}
        />
        <div className="pw-demo__footer">
          <span className="pw-demo__readout">
            {t("photoWall.readout")}: {lights.length}
          </span>
          <Button variant="secondary" onClick={reset}>
            {t("photoWall.reset")}
          </Button>
        </div>
      </div>
    </div>
  );
}
