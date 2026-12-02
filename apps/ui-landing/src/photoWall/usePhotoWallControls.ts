import {
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import type { WallParams } from "@ilovecode33/photo-wall";
import {
  clamp,
  INITIAL_LIGHTS,
  lightToStageX,
  stageXToLight,
  WALL_PARAMS,
  type DemoLight,
} from "./scene";

export function usePhotoWallControls(stageRef: RefObject<HTMLDivElement | null>) {
  const dragging = useRef<string | null>(null);
  const [lights, setLights] = useState<DemoLight[]>(INITIAL_LIGHTS);
  const [selectedLightId, setSelectedLightId] = useState(INITIAL_LIGHTS[0].id);
  const [params, setParams] = useState<WallParams>(WALL_PARAMS);
  const selectedLight = lights.find((item) => item.id === selectedLightId) ?? lights[0];

  const moveLight = (id: string, stageX: number, stageY: number) => {
    setLights((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, x: clamp(stageXToLight(stageX), 5, 95), y: clamp(stageY, 2, 42) }
          : item,
      ),
    );
  };

  const positionFromPointer = (event: ReactPointerEvent) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return {
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    };
  };

  const onPointerDown = (id: string) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic or unsupported pointer capture; dragging still works.
    }
    dragging.current = id;
    setSelectedLightId(id);
    const position = positionFromPointer(event);
    if (position) moveLight(id, position.x, position.y);
  };

  const onPointerMove = (id: string) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragging.current !== id) return;
    const position = positionFromPointer(event);
    if (position) moveLight(id, position.x, position.y);
  };

  const onPointerUp = () => {
    dragging.current = null;
  };

  const onKeyDown = (id: string) => (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 2 : 1;
    const deltas: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = deltas[event.key];
    if (!delta) return;
    event.preventDefault();
    moveLight(id, lightToStageX(selectedLight.x) + delta[0] * 1.64, selectedLight.y + delta[1]);
  };

  const updateSelectedLight = (patch: Partial<DemoLight>) => {
    setLights((current) =>
      current.map((item) => (item.id === selectedLight.id ? { ...item, ...patch } : item)),
    );
  };

  const reset = () => {
    setLights(INITIAL_LIGHTS);
    setParams(WALL_PARAMS);
    setSelectedLightId(INITIAL_LIGHTS[0].id);
  };

  return {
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
  };
}
