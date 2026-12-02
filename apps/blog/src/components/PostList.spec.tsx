import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { PostList } from "./PostList";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("PostList", () => {
  test("renders empty state when the feed returns no posts", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ posts: [] })),
    );

    render(
      <MemoryRouter>
        <UIFoundation dictionaries={DICTIONARIES}>
          <PostList />
        </UIFoundation>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Posts" })).toBeInTheDocument();
    expect(await screen.findByText("No posts published yet.")).toBeInTheDocument();
  });
});
