import type {
  DockNavigationHandle,
  DockNavigationProps,
  GestureSnapshot,
} from "@ilovecode33/ui-types";
import styles from "./DockNavigation.module.css";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { FloatingBar } from "./FloatingBar";
import { useDockMotion } from "../hooks/dock/useDockMotion";
import { useSegmentPillDrag } from "../hooks/segmentPillDrag";

/**
 * Floating dock that collapses to a compact strip and expands into a wrapped
 * panel, keeping the active item centred while collapsed. Collapse is controlled
 * when `collapsed` is passed, otherwise tracked internally; the ref exposes
 * `toggle`/`setCollapsed`. Item labels come from `items`; `label`, `collapseLabel`
 * and `expandLabel` are props with English defaults.
 */
export const DockNavigation = forwardRef<DockNavigationHandle, DockNavigationProps>(
  function DockNavigation(
    {
      items,
      activeId,
      onSelect,
      label = "Navigation",
      collapsible = true,
      collapsed: controlledCollapsed,
      defaultCollapsed = false,
      onCollapsedChange,
      collapseLabel = "Collapse",
      expandLabel = "Expand",
      deform = true,
      className = "",
    },
    ref,
  ) {
    const [internalCollapsed, setInternalCollapsed] = useState(defaultCollapsed);
    const collapsed = controlledCollapsed ?? internalCollapsed;
    const dockRef = useRef<HTMLDivElement>(null);
    const { captureBeforeCollapseChange } = useDockMotion({ dockRef, collapsed, activeId });

    /**
     * Snapshots the current bar/dock geometry before a collapse change, updates
     * internal state only when uncontrolled, then notifies `onCollapsedChange`.
     */
    const changeCollapsed = (next: boolean) => {
      captureBeforeCollapseChange();
      if (controlledCollapsed === undefined) setInternalCollapsed(next);
      onCollapsedChange?.(next);
    };

    useImperativeHandle(
      ref,
      () => ({
        toggle: () => changeCollapsed(!collapsed),
        setCollapsed: changeCollapsed,
      }),
      [collapsed, controlledCollapsed, onCollapsedChange],
    );

    const pill = useSegmentPillDrag({
      values: items.map((item) => item.id),
      value: activeId ?? items[0]?.id ?? "",
      onChange: (id) => onSelect?.(id),
      deform,
      gestureOwner: "external",
      layoutKey: collapsed,
    });
    const thumbTransition = pill.thumbStyle.transition;
    const dockThumbStyle = {
      ...pill.thumbStyle,
      top: pill.geometry.top ?? 0,
      height: pill.geometry.height ?? 0,
      bottom: "auto",
      transition:
        !thumbTransition || thumbTransition === "none"
          ? "none"
          : `${thumbTransition}, top var(--dur) var(--ease), height var(--dur) var(--ease)`,
    };
    // The dock element is both the collapse geometry source and the pill track.
    const pillTrackRef = pill.trackRef;
    const attachDock = (node: HTMLDivElement | null) => {
      dockRef.current = node;
      pillTrackRef.current = node;
    };

    /**
     * The floating bar owns the pointer gesture: it deforms like a `Deformable`
     * surface and reports every snapshot here. The pill rides the same gesture,
     * so a press anywhere on the bar first positions the pill under the finger
     * and then slides it; the collapsed/expanded layouts share the code path.
     */
    const grabbed = useRef(false);
    const handleSurfaceGesture = (snapshot: GestureSnapshot) => {
      const point = snapshot.point;
      if (!point) return;
      if (snapshot.phase === "idle") {
        if (!grabbed.current) return;
        grabbed.current = false;
        pill.gesture.end(point.x, point.y, {
          cancelled: snapshot.cancelled,
          pointerType: snapshot.pointerType,
        });
        return;
      }
      if (!grabbed.current) {
        // The bar's own deform gesture starts at the press, so the pill is
        // positioned under the finger before any movement.
        grabbed.current = true;
        pill.gesture.start(point.x, point.y);
        return;
      }
      if (snapshot.phase === "dragging") pill.gesture.move(point.x, point.y);
    };

    return (
      <FloatingBar
        position="bottom"
        label={label}
        collapsible={collapsible}
        collapsed={collapsed}
        onCollapsedChange={changeCollapsed}
        collapseLabel={collapseLabel}
        expandLabel={expandLabel}
        deform={deform}
        // Both axes, like any `Deformable` surface: the bar leans up/down as
        // well as sideways, while `touch-action: pan-y` keeps vertical touch
        // scrolls on the page. The pill itself still only uses the x delta.
        touchAction="pan-y"
        onGesture={handleSurfaceGesture}
        className={className}
      >
        <div
          key={collapsed ? "compact" : "expanded"}
          ref={attachDock}
          data-ui="dock"
          className={[
            styles["ui-dock"],
            styles["ui-dock--enter"],
            styles[collapsed ? "is-collapsed" : ""] || "",
            styles[collapsed && items.length < 3 ? "is-short" : ""] || "",
            styles[pill.dragging ? "is-dragging" : ""] || "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {pill.slots && (
            <div
              ref={pill.thumbRef}
              className={styles["ui-dock__thumb"]}
              data-ui="dock__thumb"
              style={dockThumbStyle}
            >
              <div
                ref={pill.shiftRef}
                className={[
                  styles["ui-dock__thumb-shift"],
                  pill.dragging ? styles["is-active"] : "",
                  pill.dragging || pill.hoveredIndex === pill.highlightedIndex
                    ? styles["is-hovered"]
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                data-ui="dock__thumb-shift"
                style={pill.shiftStyle}
              />
            </div>
          )}
          {items.map((item, index) => {
            const current = item.id === activeId;
            const highlighted = index === pill.highlightedIndex;
            const itemClass = [
              styles["ui-dock__item"],
              styles[highlighted ? "is-current" : ""] || "",
            ]
              .filter(Boolean)
              .join(" ");
            const content = (
              <>
                {item.icon}
                {item.label}
              </>
            );
            if (item.href) {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  draggable={false}
                  data-index={index}
                  className={itemClass}
                  onDragStart={(event) => event.preventDefault()}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== "touch") pill.setHoveredIndex(index);
                  }}
                  onPointerLeave={() => pill.setHoveredIndex(null)}
                  data-active={current}
                  aria-current={current ? "page" : undefined}
                  onClick={(event) => onSelect?.(item.id, event)}
                >
                  {content}
                </a>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                data-index={index}
                className={itemClass}
                onPointerEnter={(event) => {
                  if (event.pointerType !== "touch") pill.setHoveredIndex(index);
                }}
                onPointerLeave={() => pill.setHoveredIndex(null)}
                data-active={current}
                aria-current={current ? "location" : undefined}
                onClick={(event) => onSelect?.(item.id, event)}
              >
                {content}
              </button>
            );
          })}
        </div>
      </FloatingBar>
    );
  },
);
