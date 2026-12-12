import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { WallImageSlot } from "./WallImageSlot";

describe("WallImageSlot", () => {
  test("matches its structural snapshot", () => {
    expectComponentSnapshot(<WallImageSlot src="/photos/one.jpg" className="photo" />);
  });

  test("forwards responsive hints and loading priority to the img", () => {
    const { container } = render(
      <WallImageSlot
        src="/photos/wall.webp"
        srcSet="/photos/thumb.webp 640w, /photos/wall.webp 1280w"
        sizes="41vw"
        loading="lazy"
        fetchPriority="high"
        className="photo"
      />,
    );
    const img = container.querySelector("img");
    expect(img?.getAttribute("srcset")).toBe("/photos/thumb.webp 640w, /photos/wall.webp 1280w");
    expect(img?.getAttribute("sizes")).toBe("41vw");
    expect(img?.getAttribute("loading")).toBe("lazy");
    expect(img?.getAttribute("fetchpriority")).toBe("high");
  });
});
