import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { WallImageSlot } from "./WallImageSlot";

class FakeImage {
  static instances: FakeImage[] = [];
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  srcset = "";
  sizes = "";
  #src = "";
  constructor(private readonly fail: boolean) {
    FakeImage.instances.push(this);
  }
  set src(value: string) {
    this.#src = value;
    if (this.fail) this.onerror?.();
    else this.onload?.();
  }
  get src() {
    return this.#src;
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  FakeImage.instances = [];
});

describe("WallImageSlot", () => {
  test("matches its structural snapshot", () => {
    expectComponentSnapshot(<WallImageSlot src="/photos/one.jpg" className="photo" />);
  });

  test("forwards responsive hints to the img", () => {
    const { container } = render(
      <WallImageSlot
        src="/photos/wall.webp"
        srcSet="/photos/thumb.webp 640w, /photos/wall.webp 1280w"
        sizes="41vw"
        className="photo"
      />,
    );
    const img = container.querySelector("img");
    expect(img?.getAttribute("srcset")).toBe("/photos/thumb.webp 640w, /photos/wall.webp 1280w");
    expect(img?.getAttribute("sizes")).toBe("41vw");
  });

  test("crossfades to the new src after it preloads, carrying srcset/sizes", () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "Image",
      class extends FakeImage {
        constructor() {
          super(false);
        }
      },
    );
    const srcSet = "/photos/thumb.webp 640w, /photos/wall.webp 1280w";
    const { container, rerender } = render(<WallImageSlot src="/photos/one.webp" />);
    rerender(<WallImageSlot src="/photos/two.webp" srcSet={srcSet} sizes="41vw" />);
    const preload = FakeImage.instances.at(-1);
    expect(preload?.src).toBe("/photos/two.webp");
    expect(preload?.srcset).toBe(srcSet);
    expect(preload?.sizes).toBe("41vw");
    act(() => {
      vi.advanceTimersByTime(360);
    });
    const img = container.querySelector("img");
    expect(img?.getAttribute("src")).toBe("/photos/two.webp");
  });

  test("falls back to the new src immediately when preload errors", () => {
    vi.stubGlobal(
      "Image",
      class extends FakeImage {
        constructor() {
          super(true);
        }
      },
    );
    const { container, rerender } = render(<WallImageSlot src="/photos/one.webp" />);
    rerender(<WallImageSlot src="/photos/broken.webp" />);
    const img = container.querySelector("img");
    expect(img?.getAttribute("src")).toBe("/photos/broken.webp");
  });
});
