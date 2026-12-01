/// <reference types="@types/bun" />

/**
 * Globals installed by `scripts/bun-test-preload.ts`. Bun has no
 * `stubGlobal`, so the preload tracks replaced globals and restores them after
 * every test.
 */
declare global {
  /** Replaces a global for the current test; the preload restores it. */
  function stubGlobal(key: string, value: unknown): void;
  /** Restores every global replaced by `stubGlobal`. */
  function unstubAllGlobals(): void;
}

/**
 * Jest-DOM assertions the preload extends onto Bun's `expect`. They are listed
 * explicitly instead of reusing `TestingLibraryMatchers`, whose `toEqual`/other
 * Jest overloads would shadow Bun's own matcher signatures.
 */
declare module "bun:test" {
  interface Matchers<T> {
    toBeInTheDocument(): T;
    toBeVisible(): T;
    toBeHidden(): T;
    toBeDisabled(): T;
    toBeEnabled(): T;
    toBeRequired(): T;
    toBeChecked(): T;
    toHaveFocus(): T;
    toHaveTextContent(text: string | RegExp): T;
    toHaveAttribute(name: string, value?: string | RegExp): T;
    toHaveClass(...classNames: string[]): T;
    toHaveValue(value?: string | number | string[] | null): T;
    toHaveStyle(css: string | Record<string, string>): T;
  }
}

export {};
