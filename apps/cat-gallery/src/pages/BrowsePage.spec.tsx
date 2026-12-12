// @vitest-environment happy-dom
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n/I18nContext";
import BrowsePage, { largestSrcFromSrcSet } from "./BrowsePage";

const { enterFullscreen, exitFullscreen, isFullscreen } = vi.hoisted(() => ({
  enterFullscreen: vi.fn(async () => {}),
  exitFullscreen: vi.fn(async () => {}),
  isFullscreen: vi.fn(() => false),
}));

vi.mock("@ilovecode33/photo-wall", () => ({
  enterFullscreen,
  exitFullscreen,
  isFullscreen,
}));

vi.mock("../context/GalleryContext", () => ({
  useGallery: () => ({
    loading: false,
    images: [
      {
        id: "longan-1",
        src: "https://example.test/a-1280.webp",
        thumbSrc: "https://example.test/a-640.webp",
        srcSet:
          "https://example.test/a-640.webp 640w, https://example.test/a-1280.webp 1280w, https://example.test/a-2400.webp 2400w",
        title: "",
        description: "",
        tags: [],
        createdAt: "2024-08-10",
        width: 2400,
        height: 2000,
        sourceHash: "a",
      },
      {
        id: "longan-2",
        src: "https://example.test/b-1280.webp",
        thumbSrc: "https://example.test/b-640.webp",
        srcSet: "https://example.test/b-640.webp 640w, https://example.test/b-1280.webp 1280w",
        title: "Second cat",
        description: "",
        tags: [],
        createdAt: "2024-08-11",
        width: 1280,
        height: 960,
        sourceHash: "b",
      },
    ],
  }),
}));

function PathProbe() {
  const location = useLocation();
  return <output data-testid="path">{location.pathname}</output>;
}

function renderBrowse() {
  return render(
    <MemoryRouter initialEntries={["/browse"]}>
      <I18nProvider>
        <BrowsePage />
        <PathProbe />
      </I18nProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.setItem("gallery.locale", "en");
  enterFullscreen.mockClear();
  exitFullscreen.mockClear();
  isFullscreen.mockReturnValue(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("BrowsePage", () => {
  it("shows Longan immediately: hero image, name, birthday, spayed badge, and back-to-show", () => {
    renderBrowse();
    expect(screen.getByText("Longan (桂圓)")).toBeTruthy();
    expect(screen.getByText(/Born 10 Aug 2024/)).toBeTruthy();
    expect(screen.getByText("Spayed kitty")).toBeTruthy();

    const heroButton = screen.getByRole("button", { name: "Meet Longan" });
    const heroImg = heroButton.querySelector("img");
    expect(heroImg?.getAttribute("src")).toBe("https://example.test/a-2400.webp");

    fireEvent.click(screen.getByRole("button", { name: "Back to the wall" }));
    expect(screen.getByTestId("path").textContent).toBe("/show");
  });

  it("opens the lightbox from the hero at the largest variant and toggles browser fullscreen", () => {
    renderBrowse();
    fireEvent.click(screen.getByRole("button", { name: "Meet Longan" }));

    const dialog = screen.getByRole("dialog");
    const img = dialog.querySelector("img");
    expect(img?.getAttribute("src")).toBe("https://example.test/a-2400.webp");
    expect(dialog.textContent).toContain("1 / 2");

    fireEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
    expect(enterFullscreen).toHaveBeenCalledTimes(1);
  });

  it("largestSrcFromSrcSet picks the widest candidate regardless of order", () => {
    expect(largestSrcFromSrcSet("a.webp 640w, b.webp 2400w, c.webp 1280w")).toBe("b.webp");
    expect(largestSrcFromSrcSet(undefined)).toBeUndefined();
    expect(largestSrcFromSrcSet("")).toBeUndefined();
  });
});
