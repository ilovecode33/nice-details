import { useCallback, useEffect, useState } from "react";
import { useRoom } from "../context/RoomContext";
import { DEFAULT_WALL_PARAMS, type WallParams } from "@ilovecode33/image-gallery-shared";
import { copyToClipboard, statusTime } from "../components/DashboardParts";
import { WallPreview } from "../components/WallPreview";
import { useI18n } from "../i18n/I18nContext";
import type { TranslationKey } from "../i18n/translations";
import { Button, Card, Row, SliderRow, Stack, Stat } from "../ui";
import styles from "./WallSettingsPage.module.css";

interface SliderDef {
  key: keyof WallParams;
  label: TranslationKey;
  min: number;
  max: number;
  step: number;
  fmt: (v: number) => string;
}

const LAYOUT_SLIDERS: SliderDef[] = [
  { key: "gap", label: "param.gap", min: 1, max: 15, step: 0.1, fmt: (v) => `${v.toFixed(1)}%` },
  {
    key: "maxFrameHeight",
    label: "param.maxFrameHeight",
    min: 30,
    max: 100,
    step: 1,
    fmt: (v) => `${v.toFixed(0)}vh`,
  },
  {
    key: "safeTop",
    label: "param.safeTop",
    min: 0,
    max: 15,
    step: 0.5,
    fmt: (v) => `${v.toFixed(1)}vh`,
  },
  {
    key: "safeBottom",
    label: "param.safeBottom",
    min: 85,
    max: 100,
    step: 0.5,
    fmt: (v) => `${v.toFixed(1)}vh`,
  },
];
const SHADOW_SLIDERS: SliderDef[] = [
  {
    key: "shadowXBase",
    label: "param.shadowXBase",
    min: 0,
    max: 0.2,
    step: 0.005,
    fmt: (v) => v.toFixed(3),
  },
  {
    key: "shadowYBase",
    label: "param.shadowYBase",
    min: 0,
    max: 0.2,
    step: 0.005,
    fmt: (v) => v.toFixed(3),
  },
  {
    key: "shadowBlurBase",
    label: "param.shadowBlurBase",
    min: 0,
    max: 1.5,
    step: 0.01,
    fmt: (v) => v.toFixed(2),
  },
  {
    key: "shadowAlphaBase",
    label: "param.shadowAlphaBase",
    min: 0,
    max: 0.5,
    step: 0.01,
    fmt: (v) => v.toFixed(2),
  },
];
const LIGHT_SLIDERS: SliderDef[] = [
  { key: "zMax", label: "param.zMax", min: 40, max: 200, step: 1, fmt: (v) => `${v.toFixed(0)}px` },
  {
    key: "tiltRange",
    label: "param.tiltRange",
    min: 0,
    max: 5,
    step: 0.1,
    fmt: (v) => `${v.toFixed(1)}°`,
  },
  {
    key: "highlightBase",
    label: "param.highlightBase",
    min: 0,
    max: 0.5,
    step: 0.01,
    fmt: (v) => v.toFixed(2),
  },
];

export default function WallSettingsPage() {
  const { state, showerStatus, params, sendControl, sendParamsDebounced } = useRoom();
  const { t } = useI18n();
  const [localSpeed, setLocalSpeed] = useState(state.speed || 1);

  const changeSpeed = (v: number) => {
    setLocalSpeed(v);
    sendControl({ speed: v });
  };
  const togglePlay = () => sendControl({ playing: !state.playing });

  useEffect(() => {
    setLocalSpeed(state.speed || 1);
  }, [state.speed]);
  const [copied, setCopied] = useState(false);

  // Slider changes update local UI instantly; the WS broadcast is debounced.
  const updateParam = useCallback(
    (key: keyof WallParams, value: number) => {
      sendParamsDebounced({ ...params, [key]: value });
    },
    [params, sendParamsDebounced],
  );

  const doCopy = () => {
    copyToClipboard(JSON.stringify(params, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };
  const newSeed = () =>
    sendControl({
      params,
      seed: (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0,
      playing: true,
    });
  const resetDefaults = () =>
    sendControl({ params: { ...DEFAULT_WALL_PARAMS }, seed: state.seed, playing: state.playing });

  const sliders = (rows: SliderDef[]) =>
    rows.map((s) => (
      <SliderRow
        key={String(s.key)}
        label={t(s.label)}
        min={s.min}
        max={s.max}
        step={s.step}
        fmt={s.fmt}
        value={params[s.key]}
        onChange={(v) => updateParam(s.key, v)}
      />
    ));

  return (
    <div className={styles["wall-control-layout"]}>
      <div className={styles["wall-control-preview"]}>
        <WallPreview />
      </div>
      <Stack gap="md" className={styles["wall-control-panel"]}>
        <Card title={t("wall.layout")} className="ui-card--flush-sliders">
          {sliders(LAYOUT_SLIDERS)}
        </Card>
        <Card title={t("wall.spotlight")} className="ui-card--flush-sliders">
          {sliders(SHADOW_SLIDERS)}
        </Card>
        <Card title={t("wall.frameLight")} className="ui-card--flush-sliders">
          {sliders(LIGHT_SLIDERS)}
        </Card>
        <Card title={t("wall.playback")}>
          <Button variant={state.playing ? "secondary" : "primary"} block onClick={togglePlay}>
            {state.playing ? t("wall.pause") : t("wall.resume")}
          </Button>
          <div data-ui="card__divider" />
          <SliderRow
            label={t("wall.speed")}
            min={0.25}
            max={4}
            step={0.25}
            fmt={(v) => `${v.toFixed(2)}×`}
            value={localSpeed}
            onChange={changeSpeed}
          />
        </Card>
        <Card title={t("wall.actions")}>
          <Row>
            <Button variant="primary" onClick={newSeed}>
              {t("wall.newSeed")}
            </Button>
            <Button onClick={resetDefaults}>{t("wall.resetDefaults")}</Button>
            <Button onClick={doCopy}>{copied ? t("wall.copied") : t("wall.copyParams")}</Button>
          </Row>
        </Card>
        <Card title={t("wall.liveStatus")}>
          <div data-ui="stat-grid">
            <Stat label={t("wall.currentSeed")} value={state.seed || "—"} tone="accent" />
            <Stat label={t("wall.framesRendered")} value={showerStatus?.frames ?? "—"} />
            <Stat label={t("wall.photosLoaded")} value={showerStatus?.images ?? "—"} />
            <Stat
              label={t("wall.displayOnline")}
              value={showerStatus ? (showerStatus.online ? t("common.yes") : t("common.no")) : "—"}
              tone={showerStatus?.online ? "success" : showerStatus ? "danger" : undefined}
            />
            <Stat
              label={t("wall.lastReport")}
              value={showerStatus ? statusTime(showerStatus.updatedAt) : "—"}
            />
          </div>
        </Card>
      </Stack>
    </div>
  );
}
