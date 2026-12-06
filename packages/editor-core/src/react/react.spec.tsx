import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import { RichTextEditor, reactReferencePlugin, useReferenceActions } from "./index";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const roots: Root[] = [];
const containers: HTMLElement[] = [];

function mount(element: React.ReactElement): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const root = createRoot(container);
  roots.push(root);
  act(() => {
    root.render(element);
  });
  return container;
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    act(() => root.unmount());
  }
  for (const container of containers.splice(0)) {
    container.remove();
  }
});

function TestReferenceControls() {
  const { insertReference, updateReferenceLabels, focus } = useReferenceActions();
  return (
    <div>
      <button
        type="button"
        data-action="insert"
        onClick={() => {
          insertReference({ kind: "objective", id: "obj-1", label: "Launch v2" });
          focus();
        }}
      >
        Insert
      </button>
      <button
        type="button"
        data-action="relabel"
        onClick={() => {
          updateReferenceLabels((ref) => (ref.id === "obj-1" ? "Launch v3" : null));
        }}
      >
        Relabel
      </button>
    </div>
  );
}

describe("@ilovecode33/editor-core/react", () => {
  test("mounts RichTextEditor, inserts atomic DecoratorNode chip, selects, relabels, and deletes it", async () => {
    const onChange = vi.fn();
    const container = mount(
      <RichTextEditor
        label="Body"
        initialText={"Line 1\nLine 2"}
        plugins={[reactReferencePlugin]}
        toolbar={<TestReferenceControls />}
        onChange={onChange}
      />,
    );

    const textbox = container.querySelector('[role="textbox"]');
    expect(textbox).not.toBeNull();
    expect(textbox?.textContent).toContain("Line 1");
    expect(onChange).toHaveBeenCalled();

    const insertBtn = container.querySelector<HTMLButtonElement>('[data-action="insert"]')!;
    await act(async () => {
      insertBtn.click();
      await Promise.resolve();
    });

    const chip = container.querySelector<HTMLElement>('[data-editor-ref="true"]');
    expect(chip).not.toBeNull();
    expect(chip?.getAttribute("contenteditable")).toBe("false");
    expect(chip?.textContent).toBe("Launch v2");

    // Click selects the whole chip atomically.
    await act(async () => {
      chip?.click();
      await Promise.resolve();
    });
    expect(container.querySelector('[data-editor-ref="true"]')?.getAttribute("data-selected")).toBe(
      "true",
    );

    // Relabel updates chip text in place.
    const relabelBtn = container.querySelector<HTMLButtonElement>('[data-action="relabel"]')!;
    await act(async () => {
      relabelBtn.click();
      await Promise.resolve();
    });
    expect(container.querySelector('[data-editor-ref="true"]')?.textContent).toBe("Launch v3");

    // Backspace deletes the selected chip atomically.
    await act(async () => {
      textbox?.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Backspace", bubbles: true, cancelable: true }),
      );
      await Promise.resolve();
    });
    expect(container.querySelector('[data-editor-ref="true"]')).toBeNull();
  });

  test("seeds from initialHTML with inline references and supports readonly mode", () => {
    const onChange = vi.fn();
    const container = mount(
      <RichTextEditor
        label="Readonly Body"
        readonly
        initialHTML='<p>Hello <span data-editor-ref="true" data-ref-kind="objective" data-ref-id="obj-1">Goal</span></p>'
        plugins={[reactReferencePlugin]}
        onChange={onChange}
      />,
    );

    const chip = container.querySelector<HTMLElement>('[data-editor-ref="true"]');
    expect(chip?.textContent).toBe("Goal");

    // Clicking in readonly mode does not select the chip.
    act(() => {
      chip?.click();
    });
    expect(chip?.getAttribute("data-selected")).toBeNull();

    const lastSnapshot = onChange.mock.calls.at(-1)?.[0];
    expect(lastSnapshot?.references).toEqual([{ kind: "objective", id: "obj-1", label: "Goal" }]);
  });
});
