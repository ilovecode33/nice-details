import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { ArticleView } from "./ArticleView";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ArticleView", () => {
  test("renders article content after fetching markdown post", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          slug: "sample",
          date: "2026-12-01",
          title: "Sample",
          markdown: "# Sample\n\nBody copy.",
        }),
      ),
    );

    render(
      <MemoryRouter initialEntries={["/posts/sample"]}>
        <UIFoundation dictionaries={DICTIONARIES}>
          <Routes>
            <Route path="/posts/:slug" element={<ArticleView />} />
          </Routes>
        </UIFoundation>
      </MemoryRouter>,
    );

    const content = await screen.findByLabelText("Article content");
    expect(content.innerHTML).toContain("Body copy.");
  });
});
