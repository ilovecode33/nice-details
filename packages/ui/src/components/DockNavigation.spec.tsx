import { describe, expect, test } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { DockNavigation } from "./DockNavigation";
import type { DockNavigationHandle } from "@ilovecode33/ui-types";

describe("DockNavigation", () => {
  const items = [
    { id: "posts", label: "Posts", href: "/" },
    { id: "about", label: "About", href: "/about" },
  ];

  test("renders links and marks the active route", () => {
    render(<DockNavigation label="Site navigation" items={items} activeId="posts" />);
    expect(screen.getByRole("toolbar", { name: "Site navigation" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Posts" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "About" })).not.toHaveAttribute("aria-current");
  });

  test("renders buttons when no href is supplied and reports selection", () => {
    let selected = "";
    render(
      <DockNavigation
        items={[
          { id: "button", label: "Button" },
          { id: "layout", label: "Layout" },
        ]}
        activeId="button"
        onSelect={(id) => {
          selected = id;
        }}
      />,
    );
    expect(screen.getByRole("button", { name: "Button" })).toHaveAttribute(
      "aria-current",
      "location",
    );
    const button = screen.getByRole("button", { name: "Layout" });
    expect(button).not.toHaveAttribute("aria-current");
    fireEvent.click(button);
    expect(selected).toBe("layout");
  });

  test("marks the active item in the expanded dock too", () => {
    render(<DockNavigation label="Dock" items={items} activeId="about" />);
    const strip = document.querySelector<HTMLElement>('[data-ui="dock"]');
    expect(strip?.className).not.toContain("is-collapsed");
    expect(screen.getByRole("link", { name: "About" }).className).toContain("is-current");
    expect(screen.getByRole("link", { name: "Posts" }).className).not.toContain("is-current");
  });

  test("keeps the active bubble aligned with its row while the dock wraps and collapses", () => {
    const original = Element.prototype.getBoundingClientRect;
    let collapsed = false;
    let scrollLeft = 0;
    const wrappedItems = [
      { id: "first", label: "First" },
      { id: "second", label: "Second" },
      { id: "third", label: "Third" },
    ];
    Element.prototype.getBoundingClientRect = function () {
      if (this instanceof HTMLElement && this.dataset.ui === "dock") {
        return new DOMRect(0, 0, 300, collapsed ? 44 : 92);
      }
      if (this instanceof HTMLElement && this.dataset.index !== undefined) {
        const index = Number(this.dataset.index);
        const top = !collapsed && index === 2 ? 48 : 0;
        const left = collapsed ? index * 100 - scrollLeft : index === 2 ? 0 : index * 80;
        return new DOMRect(left, top, 80, 44);
      }
      return original.call(this);
    };

    try {
      const view = render(
        <DockNavigation label="Dock" items={wrappedItems} activeId="third" collapsed={collapsed} />,
      );

      const getThumb = () => document.querySelector<HTMLElement>('[data-ui="dock__thumb"]');
      expect(getThumb()?.style.top).toBe("48px");
      expect(getThumb()?.style.height).toBe("44px");
      expect(getThumb()?.style.bottom).toBe("auto");

      collapsed = true;
      view.rerender(
        <DockNavigation label="Dock" items={wrappedItems} activeId="third" collapsed={collapsed} />,
      );
      expect(getThumb()?.style.top).toBe("0px");
      expect(getThumb()?.style.height).toBe("44px");

      const collapsedTrack = document.querySelector<HTMLDivElement>('[data-ui="dock"]');
      if (!collapsedTrack) throw new Error("Expected collapsed dock track");
      scrollLeft = 150;
      collapsedTrack.scrollLeft = scrollLeft;
      fireEvent.scroll(collapsedTrack);
      expect(getThumb()?.style.left).toBe("200px");

      collapsed = false;
      view.rerender(
        <DockNavigation label="Dock" items={wrappedItems} activeId="third" collapsed={collapsed} />,
      );
      expect(getThumb()?.style.top).toBe("48px");
      expect(getThumb()?.style.height).toBe("44px");
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  test("collapses to a scrollable strip with the active item highlighted", () => {
    render(<DockNavigation label="Dock" items={items} activeId="about" defaultCollapsed />);
    const strip = document.querySelector<HTMLElement>('[data-ui="dock"]');
    expect(strip?.className).toContain("is-collapsed");
    expect(screen.getByRole("button", { name: "Expand" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("link", { name: "About" }).className).toContain("is-current");
    expect(screen.getByRole("link", { name: "Posts" }).className).not.toContain("is-current");
  });

  test("drag-selects the item under the pointer", () => {
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this instanceof HTMLElement && this.dataset.index !== undefined) {
        const index = Number(this.dataset.index);
        return new DOMRect(index * 60, 0, 60, 44);
      }
      if (this instanceof HTMLElement && this.dataset.ui === "dock") {
        return new DOMRect(0, 0, 180, 44);
      }
      return original.call(this);
    };

    try {
      let selected = "";
      render(
        <DockNavigation
          items={[
            { id: "one", label: "One" },
            { id: "two", label: "Two" },
          ]}
          activeId="one"
          onSelect={(id) => {
            selected = id;
          }}
        />,
      );
      const dock = document.querySelector<HTMLElement>('[data-ui="dock"]');
      if (!dock) throw new Error("dock missing");
      const one = screen.getByRole("button", { name: "One" });

      fireEvent.pointerDown(one, {
        pointerId: 7,
        pointerType: "touch",
        clientX: 30,
        clientY: 20,
      });
      fireEvent.pointerMove(dock, {
        pointerId: 7,
        pointerType: "touch",
        clientX: 90,
        clientY: 20,
      });
      fireEvent.pointerUp(dock, {
        pointerId: 7,
        pointerType: "touch",
        clientX: 90,
        clientY: 20,
      });

      expect(selected).toBe("two");
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  test("deforms the floating surface during a pill drag and rests afterwards", () => {
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this instanceof HTMLElement && this.dataset.index !== undefined) {
        const index = Number(this.dataset.index);
        return new DOMRect(index * 60, 0, 60, 44);
      }
      if (this instanceof HTMLElement && this.dataset.ui === "dock") {
        return new DOMRect(0, 0, 180, 44);
      }
      return original.call(this);
    };

    try {
      render(
        <DockNavigation
          items={[
            { id: "one", label: "One" },
            { id: "two", label: "Two" },
          ]}
          activeId="one"
          onSelect={() => {}}
        />,
      );
      const dock = document.querySelector<HTMLElement>('[data-ui="dock"]');
      if (!dock) throw new Error("dock missing");
      const bar = dock.closest<HTMLElement>('[data-ui="floating-bar"]');
      const surface = bar?.querySelector<HTMLElement>('[class*="ui-floating__surface"]');
      if (!surface) throw new Error("floating surface missing");
      expect(surface.style.transform).toBe("");

      const one = screen.getByRole("button", { name: "One" });
      fireEvent.pointerDown(one, {
        pointerId: 9,
        pointerType: "touch",
        clientX: 30,
        clientY: 20,
      });
      fireEvent.pointerMove(dock, {
        pointerId: 9,
        pointerType: "touch",
        clientX: 110,
        clientY: 20,
      });

      // The deformation lives on the outer bar, like a Deformable surface.
      expect(surface.style.transform).toContain("translate3d");
      expect(surface.style.transform).toContain("scale(");
      expect(surface.querySelector('[class*="ui-glow"]')).toBeTruthy();
      const thumb = document.querySelector<HTMLElement>('[data-ui="dock__thumb"]');
      expect(thumb?.style.transform).toBe("");

      fireEvent.pointerUp(dock, {
        pointerId: 9,
        pointerType: "touch",
        clientX: 110,
        clientY: 20,
      });
      expect(surface.style.transform).toBe("");
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  test("grabs the pill from a press anywhere on the bar and keeps dragging", () => {
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this instanceof HTMLElement && this.dataset.index !== undefined) {
        const index = Number(this.dataset.index);
        return new DOMRect(index * 60, 0, 60, 44);
      }
      if (this instanceof HTMLElement && this.dataset.ui === "dock") {
        return new DOMRect(0, 0, 180, 44);
      }
      return original.call(this);
    };

    try {
      const selections: string[] = [];
      render(
        <DockNavigation
          items={[
            { id: "one", label: "One" },
            { id: "two", label: "Two" },
            { id: "three", label: "Three" },
          ]}
          activeId="one"
          onSelect={(id) => selections.push(id)}
        />,
      );
      const dock = document.querySelector<HTMLElement>('[data-ui="dock"]');
      if (!dock) throw new Error("dock missing");
      const thumb = document.querySelector<HTMLElement>('[data-ui="dock__thumb"]');
      if (!thumb) throw new Error("pill missing");
      expect(thumb.style.left).toBe("0px");

      // Press the bar itself over the third slot: the pill jumps under the
      // finger (still on the first item in ARIA until release).
      fireEvent.pointerDown(dock, {
        pointerId: 3,
        pointerType: "touch",
        clientX: 130,
        clientY: 20,
      });
      expect(thumb.style.left).toBe("120px");
      expect(thumb.style.transition).toBe("none");
      expect(screen.getByRole("button", { name: "One" }).getAttribute("aria-current")).toBe(
        "location",
      );

      // Continue the same gesture across the bar and release on the last slot.
      fireEvent.pointerMove(dock, {
        pointerId: 3,
        pointerType: "touch",
        clientX: 175,
        clientY: 20,
      });
      fireEvent.pointerUp(dock, {
        pointerId: 3,
        pointerType: "touch",
        clientX: 175,
        clientY: 20,
      });

      expect(selections).toEqual(["three"]);
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  test("a tap on the bar selects the slot under the finger", () => {
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this instanceof HTMLElement && this.dataset.index !== undefined) {
        const index = Number(this.dataset.index);
        return new DOMRect(index * 60, 0, 60, 44);
      }
      if (this instanceof HTMLElement && this.dataset.ui === "dock") {
        return new DOMRect(0, 0, 180, 44);
      }
      return original.call(this);
    };

    try {
      let selected = "";
      render(
        <DockNavigation
          items={[
            { id: "one", label: "One" },
            { id: "two", label: "Two" },
          ]}
          activeId="one"
          onSelect={(id) => {
            selected = id;
          }}
        />,
      );
      const dock = document.querySelector<HTMLElement>('[data-ui="dock"]');
      if (!dock) throw new Error("dock missing");

      fireEvent.pointerDown(dock, {
        pointerId: 4,
        pointerType: "touch",
        clientX: 100,
        clientY: 20,
      });
      fireEvent.pointerUp(dock, {
        pointerId: 4,
        pointerType: "touch",
        clientX: 100,
        clientY: 20,
      });

      expect(selected).toBe("two");
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  test("keeps the pill under the finger when a grab-anywhere drag keeps the selection", () => {
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this instanceof HTMLElement && this.dataset.index !== undefined) {
        const index = Number(this.dataset.index);
        return new DOMRect(index * 60, 0, 60, 44);
      }
      if (this instanceof HTMLElement && this.dataset.ui === "dock") {
        return new DOMRect(0, 0, 120, 44);
      }
      return original.call(this);
    };

    try {
      const selections: string[] = [];
      render(
        <DockNavigation
          items={[
            { id: "one", label: "One" },
            { id: "two", label: "Two" },
          ]}
          activeId="one"
          onSelect={(id) => selections.push(id)}
        />,
      );
      const dock = document.querySelector<HTMLElement>('[data-ui="dock"]');
      const thumb = document.querySelector<HTMLElement>('[data-ui="dock__thumb"]');
      const shift = document.querySelector<HTMLElement>('[data-ui="dock__thumb-shift"]');
      if (!dock || !thumb || !shift) throw new Error("dock parts missing");

      // Press the non-active item: the pill jumps under the finger.
      fireEvent.pointerDown(dock, {
        pointerId: 11,
        pointerType: "touch",
        clientX: 90,
        clientY: 20,
      });
      expect(thumb.style.left).toBe("60px");

      // Drag back to the active slot and release without changing the selection.
      fireEvent.pointerMove(dock, {
        pointerId: 11,
        pointerType: "touch",
        clientX: 10,
        clientY: 20,
      });
      fireEvent.pointerUp(dock, {
        pointerId: 11,
        pointerType: "touch",
        clientX: 10,
        clientY: 20,
      });

      expect(selections).toEqual([]);
      expect(thumb.style.left).toBe("0px");
      // No slide: the seat snaps and the offset is already zero, so the pill
      // stays under the finger instead of flying across the bar.
      expect(thumb.style.transition).toBe("none");
      expect(shift.style.transform).toBe("translate3d(0px, 0, 0)");
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  test("deforms on the vertical axis too, like a Deformable surface", () => {
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this instanceof HTMLElement && this.dataset.index !== undefined) {
        const index = Number(this.dataset.index);
        return new DOMRect(index * 60, 0, 60, 44);
      }
      if (this instanceof HTMLElement && this.dataset.ui === "dock") {
        return new DOMRect(0, 0, 120, 44);
      }
      return original.call(this);
    };

    try {
      render(
        <DockNavigation
          items={[
            { id: "one", label: "One" },
            { id: "two", label: "Two" },
          ]}
          activeId="one"
          onSelect={() => {}}
        />,
      );
      const dock = document.querySelector<HTMLElement>('[data-ui="dock"]');
      const surface = dock
        ?.closest<HTMLElement>('[data-ui="floating-bar"]')
        ?.querySelector<HTMLElement>('[class*="ui-floating__surface"]');
      if (!dock || !surface) throw new Error("dock surface missing");

      fireEvent.pointerDown(dock, {
        pointerId: 21,
        pointerType: "touch",
        clientX: 30,
        clientY: 20,
      });
      fireEvent.pointerMove(dock, {
        pointerId: 21,
        pointerType: "touch",
        clientX: 30,
        clientY: -20,
      });

      // Same rubber-band on y as on x: the bar leans up, it does not ignore it.
      expect(surface.style.transform).toMatch(/translate3d\(0px, -0\./);
      expect(surface.style.transform).toContain("scale(");

      fireEvent.pointerUp(dock, {
        pointerId: 21,
        pointerType: "touch",
        clientX: 30,
        clientY: -20,
      });
      expect(surface.style.transform).toBe("");
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  test("disables native link dragging so mouse drag switches href items", () => {
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this instanceof HTMLElement && this.dataset.index !== undefined) {
        const index = Number(this.dataset.index);
        return new DOMRect(index * 60, 0, 60, 44);
      }
      if (this instanceof HTMLElement && this.dataset.ui === "dock") {
        return new DOMRect(0, 0, 180, 44);
      }
      return original.call(this);
    };

    try {
      let selected = "";
      render(
        <DockNavigation
          items={items}
          activeId="posts"
          onSelect={(id) => {
            selected = id;
          }}
        />,
      );
      const dock = document.querySelector<HTMLElement>('[data-ui="dock"]');
      if (!dock) throw new Error("dock missing");
      const posts = screen.getByRole("link", { name: "Posts" });
      const about = screen.getByRole("link", { name: "About" });
      expect(posts).toHaveAttribute("draggable", "false");
      expect(about).toHaveAttribute("draggable", "false");

      const dragEvent = new Event("dragstart", { bubbles: true, cancelable: true });
      posts.dispatchEvent(dragEvent);
      expect(dragEvent.defaultPrevented).toBe(true);

      fireEvent.pointerDown(posts, {
        pointerId: 8,
        pointerType: "mouse",
        button: 0,
        clientX: 30,
        clientY: 20,
      });
      fireEvent.pointerMove(dock, {
        pointerId: 8,
        pointerType: "mouse",
        clientX: 90,
        clientY: 20,
      });
      fireEvent.pointerUp(dock, {
        pointerId: 8,
        pointerType: "mouse",
        clientX: 90,
        clientY: 20,
      });

      expect(selected).toBe("about");
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  test("keeps the pill seated on the target slot while activeId updates asynchronously", () => {
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this instanceof HTMLElement && this.dataset.index !== undefined) {
        const index = Number(this.dataset.index);
        return new DOMRect(index * 60, 0, 60, 44);
      }
      if (this instanceof HTMLElement && this.dataset.ui === "dock") {
        return new DOMRect(0, 0, 180, 44);
      }
      return original.call(this);
    };

    try {
      let pendingRoute = "";
      const view = render(
        <DockNavigation
          items={items}
          activeId="posts"
          onSelect={(id) => {
            pendingRoute = id;
          }}
        />,
      );
      const dock = document.querySelector<HTMLElement>('[data-ui="dock"]');
      const thumb = document.querySelector<HTMLElement>('[data-ui="dock__thumb"]');
      if (!dock || !thumb) throw new Error("dock or thumb missing");
      const posts = screen.getByRole("link", { name: "Posts" });

      fireEvent.pointerDown(posts, {
        pointerId: 9,
        pointerType: "mouse",
        button: 0,
        clientX: 30,
        clientY: 20,
      });
      fireEvent.pointerMove(dock, {
        pointerId: 9,
        pointerType: "mouse",
        clientX: 90,
        clientY: 20,
      });
      fireEvent.pointerUp(dock, {
        pointerId: 9,
        pointerType: "mouse",
        clientX: 90,
        clientY: 20,
      });

      expect(pendingRoute).toBe("about");
      // Even before activeId catches up (e.g. React Router startTransition),
      // the thumb stays seated at the target slot (60px) without flashing back to 0px.
      expect(thumb.style.left).toBe("60px");

      view.rerender(<DockNavigation items={items} activeId="about" />);
      expect(thumb.style.left).toBe("60px");
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  test("syncs is-current highlight with dragged pill before release while preserving aria-current until commit", () => {
    const items = [
      { id: "posts", label: "Posts" },
      { id: "about", label: "About" },
      { id: "more", label: "More" },
    ];
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this instanceof HTMLElement && this.dataset.index !== undefined) {
        const index = Number(this.dataset.index);
        return new DOMRect(index * 60, 0, 60, 44);
      }
      if (this instanceof HTMLElement && this.dataset.ui === "dock") {
        return new DOMRect(0, 0, 180, 44);
      }
      return original.call(this);
    };

    try {
      const view = render(<DockNavigation items={items} activeId="posts" onSelect={() => {}} />);
      const dock = view.container.querySelector<HTMLElement>('[data-ui="dock"]');
      if (!dock) throw new Error("dock missing");
      const posts = view.getByRole("button", { name: "Posts" });
      const about = view.getByRole("button", { name: "About" });
      const more = view.getByRole("button", { name: "More" });

      expect(posts.className).toContain("is-current");
      expect(posts.getAttribute("aria-current")).toBe("location");

      fireEvent.pointerDown(posts, {
        pointerId: 11,
        pointerType: "mouse",
        button: 0,
        clientX: 30,
        clientY: 20,
      });
      fireEvent.pointerMove(dock, {
        pointerId: 11,
        pointerType: "mouse",
        clientX: 90,
        clientY: 20,
      });

      // Highlight follows the live dragged pill over "About", while ARIA stays on committed "Posts".
      expect(posts.className).not.toContain("is-current");
      expect(about.className).toContain("is-current");
      expect(posts.getAttribute("aria-current")).toBe("location");
      expect(about.getAttribute("aria-current")).toBeNull();

      fireEvent.pointerMove(dock, {
        pointerId: 11,
        pointerType: "mouse",
        clientX: 150,
        clientY: 20,
      });

      expect(about.className).not.toContain("is-current");
      expect(more.className).toContain("is-current");
      expect(posts.getAttribute("aria-current")).toBe("location");

      fireEvent.pointerUp(dock, {
        pointerId: 11,
        pointerType: "mouse",
        clientX: 150,
        clientY: 20,
      });

      // Before activeId prop commits asynchronously, visual highlight remains seated on "More".
      expect(more.className).toContain("is-current");
      expect(posts.className).not.toContain("is-current");
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  test("activates and deactivates the pill thumb highlight state during a drag gesture", () => {
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this instanceof HTMLElement && this.dataset.index !== undefined) {
        const index = Number(this.dataset.index);
        return new DOMRect(index * 60, 0, 60, 44);
      }
      if (this instanceof HTMLElement && this.dataset.ui === "dock") {
        return new DOMRect(0, 0, 120, 44);
      }
      return original.call(this);
    };

    try {
      render(<DockNavigation items={items} activeId="posts" onSelect={() => {}} />);
      const dock = document.querySelector<HTMLElement>('[data-ui="dock"]');
      const shift = document.querySelector<HTMLElement>('[data-ui="dock__thumb-shift"]');
      if (!dock || !shift) throw new Error("dock parts missing");

      expect(shift.className).not.toContain("is-active");

      fireEvent.pointerDown(dock, {
        pointerId: 12,
        pointerType: "touch",
        clientX: 30,
        clientY: 20,
      });
      expect(shift.className).toContain("is-active");

      fireEvent.pointerUp(dock, {
        pointerId: 12,
        pointerType: "touch",
        clientX: 30,
        clientY: 20,
      });
      expect(shift.className).not.toContain("is-active");
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  test("the imperative handle toggles the dock", () => {
    const ref = createRef<DockNavigationHandle>();
    render(<DockNavigation ref={ref} label="Dock" items={items} />);
    act(() => ref.current?.toggle());
    expect(screen.getByRole("button", { name: "Expand" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <DockNavigation
        label="Site navigation"
        items={[
          { id: "posts", label: "Posts", href: "/" },
          { id: "about", label: "About", href: "/about" },
        ]}
        activeId="posts"
      />,
    );
  });
});
