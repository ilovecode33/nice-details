import { Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { lazyWithPreload } from "./lazyWithPreload";

describe("lazyWithPreload", () => {
  test("deduplicates preload and render calls for named exports", async () => {
    const Greeting = ({ name }: { name: string }) => <p>Hello {name}</p>;
    const loader = vi.fn(async () => ({ Greeting }));
    const LazyGreeting = lazyWithPreload(loader, (mod) => mod.Greeting);

    expect(LazyGreeting.isLoaded()).toBe(false);
    await Promise.all([LazyGreeting.preload(), LazyGreeting.preload()]);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(LazyGreeting.isLoaded()).toBe(true);

    render(
      <Suspense fallback={<span>Loading</span>}>
        <LazyGreeting name="World" />
      </Suspense>,
    );
    expect(await screen.findByText("Hello World")).toBeInTheDocument();
    expect(loader).toHaveBeenCalledTimes(1);
  });

  test("supports default exports without a selector", async () => {
    const Badge = () => <span>Default Export</span>;
    const loader = vi.fn(async () => ({ default: Badge }));
    const LazyBadge = lazyWithPreload(loader);

    await LazyBadge.preload();
    expect(LazyBadge.isLoaded()).toBe(true);

    render(
      <Suspense fallback={<span>Loading</span>}>
        <LazyBadge />
      </Suspense>,
    );
    expect(await screen.findByText("Default Export")).toBeInTheDocument();
  });

  test("clears cache after a transient failure so retry succeeds", async () => {
    let attempts = 0;
    const Panel = () => <span>Recovered</span>;
    const LazyPanel = lazyWithPreload(
      async () => {
        attempts += 1;
        if (attempts === 1) throw new Error("network down");
        return { Panel };
      },
      (mod) => mod.Panel,
    );

    await expect(LazyPanel.preload()).rejects.toThrow("network down");
    expect(LazyPanel.isLoaded()).toBe(false);

    await LazyPanel.preload();
    expect(LazyPanel.isLoaded()).toBe(true);
    expect(attempts).toBe(2);
  });
});
