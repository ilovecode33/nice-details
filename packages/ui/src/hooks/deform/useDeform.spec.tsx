import { describe, expect, test } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { useDeform } from "./index";

describe("useDeform", () => {
  test("sets glow variables from the press point and clears them on release", () => {
    function Probe() {
      const { handlers, style, state } = useDeform();
      return <div data-active={String(state.active)} style={style} {...handlers} />;
    }
    const { container } = render(<Probe />);
    const surface = container.firstElementChild as HTMLElement;
    fireEvent.pointerDown(surface, { clientX: 20, clientY: 10, pointerType: "mouse", button: 0 });
    expect(surface.style.getPropertyValue("--glow-x")).toBeTruthy();
    expect(surface.dataset.active).toBe("true");
    fireEvent.pointerUp(surface, { clientX: 20, clientY: 10, pointerType: "mouse", button: 0 });
    expect(surface.dataset.active).toBe("false");
  });

  test("squashes on press before any drag deflection", () => {
    function Probe() {
      const { handlers, style, state } = useDeform();
      return <div data-active={String(state.active)} style={style} {...handlers} />;
    }
    const { container } = render(<Probe />);
    const surface = container.firstElementChild as HTMLElement;
    fireEvent.pointerDown(surface, { clientX: 20, clientY: 10, pointerType: "mouse", button: 0 });
    expect(surface.style.transform).toContain("scale(0.96, 0.96)");
    fireEvent.pointerUp(surface, { clientX: 20, clientY: 10, pointerType: "mouse", button: 0 });
    // Idle restores the spring transition and drops the press transform.
    expect(surface.style.transition).toContain("var(--spring-ease)");
    expect(surface.style.transform).toBe("");
  });
});
