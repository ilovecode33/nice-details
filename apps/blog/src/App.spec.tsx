import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { UIFoundation } from "@ilovecode33/ui";
import { App } from "./App";
import { DICTIONARIES } from "./i18n";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderBlog(initialEntry = "/") {
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <UIFoundation dictionaries={DICTIONARIES}>
        <App />
      </UIFoundation>
    </MemoryRouter>,
  );
}

describe("Blog App", () => {
  test("fetches posts from API, opens an article, and renders its Markdown HTML", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/posts")) {
        return Response.json({
          posts: [
            {
              slug: "bun-today",
              date: "2026-12-01",
              title: "What Bun can do today",
              excerpt: "Summary preview from API.",
              readingMinutes: 5,
            },
          ],
        });
      }
      if (url.endsWith("/posts/bun-today")) {
        return Response.json({
          slug: "bun-today",
          date: "2026-12-01",
          title: "What Bun can do today",
          markdown: "# What Bun can do today\n\nRendered via md-render!",
        });
      }
      return new Response("Not found", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    renderBlog("/");
    expect(screen.getByRole("heading", { level: 1, name: "Posts" })).toBeInTheDocument();
    expect(
      screen.getByText("Notes on engineering, architecture, and design details."),
    ).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Loading posts" })).toBeInTheDocument();

    expect(await screen.findByText("What Bun can do today")).toBeInTheDocument();
    expect(screen.getByText("Summary preview from API.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Read article" }));
    const content = await screen.findByLabelText("Article content");
    expect(content.innerHTML).toContain("Rendered via md-render!");
  });

  test("shows retry banner on API failure and recovers on retry", async () => {
    let calls = 0;
    const fetchMock = vi.fn(async () => {
      calls += 1;
      if (calls === 1) return new Response("Server error", { status: 500 });
      return Response.json({ posts: [] });
    });
    vi.stubGlobal("fetch", fetchMock);

    renderBlog("/");
    expect(await screen.findByText("Could not load posts right now.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => {
      expect(screen.getByText("No posts published yet.")).toBeInTheDocument();
    });
  });

  test("redirects missing article slugs back to the posts list", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/posts")) {
        return Response.json({ posts: [] });
      }
      return new Response("Not found", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    renderBlog("/posts/missing-article");
    await waitFor(() => {
      expect(screen.getByText("No posts published yet.")).toBeInTheDocument();
    });
  });

  test("renders the personal blog About page and preferences", () => {
    renderBlog("/about");
    expect(
      screen.getByText(
        "My personal blog for notes on engineering, architecture, design details, and tools I build.",
      ),
    ).toBeInTheDocument();
  });
});
