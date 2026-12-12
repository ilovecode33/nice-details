// @vitest-environment happy-dom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n/I18nContext";
import type { AdminPhoto } from "./api";
import { PhotoCard } from "./PhotoCard";

function makePhoto(overrides: Partial<AdminPhoto> = {}): AdminPhoto {
  return {
    id: "abc123",
    sourceHash: "a".repeat(64),
    title: "Longan",
    description: "",
    tags: [],
    takenAt: null,
    width: 1600,
    height: 1200,
    variants: {
      thumb: {
        key: "v1/abc123/thumb.webp",
        hash: "b".repeat(64),
        width: 640,
        height: 480,
        bytes: 1234,
      },
    },
    ...overrides,
  };
}

function renderCard(photo: AdminPhoto) {
  const handlers = {
    onPatch: vi.fn(),
    onTrash: vi.fn(),
    onRestore: vi.fn(),
    onPurge: vi.fn(),
  };
  const rendered = render(
    <I18nProvider>
      <PhotoCard photo={photo} trashed={false} busy={false} {...handlers} />
    </I18nProvider>,
  );
  return { ...rendered, handlers };
}

beforeEach(() => {
  localStorage.setItem("gallery.locale", "en");
});

describe("PhotoCard thumbnail placeholder", () => {
  it("shows the skeleton placeholder until the thumbnail loads, then fades in", () => {
    const { container } = renderCard(makePhoto());
    const img = screen.getByRole("img", { name: "Longan" });
    expect(container.querySelector(".photo-thumb-skeleton")).not.toBeNull();
    expect(img.className).not.toContain("photo-thumb-loaded");

    fireEvent.load(img);

    expect(container.querySelector(".photo-thumb-skeleton")).toBeNull();
    expect(img.className).toContain("photo-thumb-loaded");
  });

  it("shows the placeholder graphic when there is no thumb variant", () => {
    const { container } = renderCard(makePhoto({ variants: {} }));
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector(".photo-thumb-placeholder")).not.toBeNull();
    expect(container.querySelector(".photo-thumb-skeleton")).toBeNull();
  });

  it("resets to the placeholder when the thumbnail source changes", () => {
    const { container, rerender } = renderCard(makePhoto());
    fireEvent.load(screen.getByRole("img", { name: "Longan" }));
    expect(container.querySelector(".photo-thumb-skeleton")).toBeNull();

    rerender(
      <I18nProvider>
        <PhotoCard
          photo={makePhoto({
            variants: {
              thumb: {
                key: "v1/abc123/other.webp",
                hash: "c".repeat(64),
                width: 640,
                height: 480,
                bytes: 42,
              },
            },
          })}
          trashed={false}
          busy={false}
          onPatch={vi.fn()}
          onTrash={vi.fn()}
          onRestore={vi.fn()}
          onPurge={vi.fn()}
        />
      </I18nProvider>,
    );
    expect(container.querySelector(".photo-thumb-skeleton")).not.toBeNull();
  });
});
