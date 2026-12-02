---
date: 2026-12-02
---

# Moving 584 tests from Rstest to Bun's test runner

This repository ran its specs with Rstest, a bundler-aware Jest replacement. That was a deliberate
choice — component tests need TypeScript, JSX, CSS Modules, and a DOM — but it meant a second test
toolchain next to Bun, which the repo already uses as its package manager and script runner. This
post records what it took to run everything with `bun test`, and the failure modes that only showed
up halfway through.

The short version: **584 tests across ten packages now run on `bun test`**, the whole suite finishes
in about four seconds warm, and the migration is one shared preload plus a handful of honest fixes.

## What changed

- **One preload, `scripts/bun-test-preload.ts`.** Every package's `test` script is
  `bun test --preload ../../scripts/bun-test-preload.ts`. The preload registers happy-dom, installs
  `fake-indexeddb/auto`, extends `expect` with the Jest-DOM matchers, cleans up Testing Library
  after each test, and installs the helpers Bun does not ship (`stubGlobal`, `unstubAllGlobals`).
- **Specs import `bun:test`.** `rs.fn` became `mock`, `rs.spyOn` became `spyOn`, and the timer
  helpers became `jest.useFakeTimers` / `advanceTimersByTime` / `useRealTimers`. Only `mock`,
  `spyOn`, and `jest` are imported where they are used.
- **Snapshots were regenerated** in Bun's format, and the shared snapshot helper now serialises
  `outerHTML` instead of passing a DOM node to `toMatchSnapshot`.
- **The coverage gate was rewritten.** Bun emits lcov rather than Istanbul JSON, so
  `scripts/check-coverage.ts` reads `coverage/lcov.info`, treats lines as statements, takes
  functions from `FNH/FNF`, and the baseline was re-measured.
- **Rstest is gone**: no `rstest.config.ts`, no setup files, no `@rstest/*` dependencies;
  `@types/bun` and the root test-only dependencies took their place.

## What actually went wrong

### 1. CSS Modules come back empty

The first run failed a hundred assertions with `Received: ""` on every `className`. `bun test` loads
`*.module.css` as a module, but it does not run the CSS pipeline, so the class map is empty and
`styles['is-success']` is `undefined`. The fix is a `Bun.plugin` in the preload that maps a CSS
module to **identity class names** by scanning the file, and resolves plain stylesheet imports to
`{}`:

```ts
plugin({
  name: "css-modules",
  setup(build) {
    build.onLoad({ filter: /\.module\.css$/ }, async ({ path }) => {
      const css = await Bun.file(path).text();
      const names = [...new Set([...css.matchAll(/\.([A-Za-z_][-\w]*)/g)].map((m) => m[1]))];
      return {
        contents: `export default ${JSON.stringify(Object.fromEntries(names.map((n) => [n, n])))};`,
        loader: "js",
      };
    });
  },
});
```

Identity names are enough: assertions only look for a fragment such as `is-success` or
`ui-floating__surface`, and snapshots regenerate from them.

### 2. The runner never exits

Tests finished, printed, and then the command sat there. happy-dom keeps window timers and listeners
alive, so the process never drained. The fix is one line — but it has to be **awaited**:

```ts
afterAll(async () => {
  await GlobalRegistrator.unregister();
});
```

A synchronous `unregister()` call left the process hanging just the same, which is why the first
attempt looked like the test command was stuck rather than slow.

### 3. One process, shared globals

Bun runs test files in the same process. A theme preference saved by one spec leaked into the next,
so `ThemeProvider` read `system` where the test expected `dark`. The preload now clears
`localStorage`, `sessionStorage`, and the document's theme attributes before every test, and calls
`jest.useRealTimers()` after each one so a spec that forgets to restore fake timers cannot freeze
the next file's timers.

### 4. Bun has no `stubGlobal`

Thirteen call sites replaced `fetch`, `matchMedia`, `localStorage`, `crypto`, or `AbortController`.
The preload tracks the original **property descriptor** and restores it — happy-dom properties are
often read-only, so assignment alone silently fails, and restoring needs `Object.defineProperty`
with a `try`/`catch` for non-configurable host properties.

### 5. Typed mocks are stricter than they look

`mock(() => undefined)` infers zero parameters and a `undefined` return, so
`onSave.mock.calls[0][0]` is a type error and `mockReturnValue("uuid-1")` is rejected. The fix is to
type the mock at the call site (`mock((_objective: Objective) => undefined)`), which also removes
the casts the old tests needed. Bun's matchers are similarly strict: `toEqual` is typed on the
received value, so widened literals (`{ status: "ended" }`) and `for (const sort of [...])` loops
needed an annotation (`PeriodProgress`, `as const`) or a flipped argument order.

### 6. `mockThrow` does not exist

Jest's `mockThrow` is missing from Bun's mock object; `mockImplementation(() => { throw … })` is the
portable spelling. The same applies to a handful of rarely used Jest helpers.

### 7. `waitFor` does not see timer-driven updates

One App test dismisses a toast and waits for it to unmount. Rstest saw the 300 ms exit timer; under
Bun the polling helper never observed it, so the test needed a real `setTimeout` wait. The same test
also matched the list's Suspense fallback `role="status"` instead of the toast, so it now finds the
toast by its message.

### 8. Coverage needed a new shape

Bun's lcov lists the preload script as a covered file, which dragged a package's numbers down by
twenty points, and it reports **no branch metric** at all. The gate now ignores files outside the
workspace, treats lines as statements, uses `FNH/FNF` for functions, and dropped the branch floor.

## Results

| Package         | Tests | Time   |
| --------------- | ----- | ------ |
| `ui`            | 219   | 1.98 s |
| `okr-web`       | 122   | 2.90 s |
| `okr-shared`    | 99    | 0.44 s |
| `ui-core`       | 41    | 0.11 s |
| `photo-wall`    | 40    | 0.45 s |
| `app-updates`   | 33    | 0.54 s |
| `persistence`   | 12    | 0.24 s |
| `editor-core`   | 7     | 0.56 s |
| `okr-realtime`  | 6     | 0.17 s |
| `state-machine` | 5     | 0.21 s |

## What to remember

The migration is mostly mechanical; the hard part is the **environment**. One documented preload
that owns happy-dom, matchers, global stubbing, fake-timer cleanup, and CSS Modules is the whole
trick. Everything else — mock typing, snapshot format, and the missing branch metric — is a small,
explicit compromise rather than a hidden one, and the suite now runs on the same runtime that
installs and builds the repository.
