import { afterEach, describe, expect, test } from "vitest";
import { createEditor } from "./createEditor";
import {
  getReferences,
  insertReference,
  referencePlugin,
  updateReferenceLabels,
} from "./referencePlugin";
import type { EditorController, EditorOptions, EditorSnapshot } from "../types";

type MountOptions = Partial<Omit<EditorOptions, "element">>;

const controllers: EditorController[] = [];
const elements: HTMLElement[] = [];

/**
 * Mount `createEditor` on a real DOM element. Track both so every case leaves
 * no listeners or nodes behind.
 */
function mount(options: MountOptions = {}): {
  controller: EditorController;
  element: HTMLElement;
} {
  const element = document.createElement("div");
  document.body.appendChild(element);
  elements.push(element);
  const controller = createEditor({ element, ...options });
  controllers.push(controller);
  return { controller, element };
}

afterEach(() => {
  for (const controller of controllers.splice(0)) controller.destroy();
  for (const element of elements.splice(0)) element.remove();
});

describe("createEditor", () => {
  test("exposes an empty document with default state", () => {
    const { controller } = mount();

    expect(controller.getHTML()).toBe("");
    expect(controller.getText()).toBe("");
    expect(controller.getState()).toEqual({
      bold: false,
      italic: false,
      heading: null,
    });
    expect(controller.isReadonly()).toBe(false);
  });

  test("marks the host element as a multiline textbox", () => {
    const { controller, element } = mount();

    expect(element.getAttribute("role")).toBe("textbox");
    expect(element.getAttribute("aria-multiline")).toBe("true");
    expect(element.contentEditable).toBe("true");
    expect(element.hasAttribute("aria-readonly")).toBe(false);
    expect(controller.isReadonly()).toBe(false);
  });

  test("seeds the document from initialHTML", () => {
    const { controller } = mount({
      initialHTML: "<p>Hello <strong>world</strong></p>",
    });

    expect(controller.getText()).toBe("Hello world");
    expect(controller.getHTML()).toContain("Hello");
    expect(controller.getHTML()).toMatch(/<strong[^>]*>world<\/strong>/);
  });

  test("setHTML replaces the document and is visible synchronously", () => {
    const { controller } = mount({ initialHTML: "<p>First</p>" });

    expect(controller.getText()).toBe("First");
    controller.setHTML("<p>Second</p>");
    expect(controller.getText()).toBe("Second");
    expect(controller.getHTML()).toContain("Second");
    expect(controller.getHTML()).not.toContain("First");
  });

  test("setHTML inserts an empty paragraph for blank HTML", () => {
    const { controller } = mount({ initialHTML: "<p>Seed</p>" });

    controller.setHTML("");
    expect(controller.getText()).toBe("");
    expect(controller.getHTML()).toBe("<p><br></p>");
  });

  test("loads content in readonly mode and reports readonly", () => {
    const { controller, element } = mount({
      readonly: true,
      initialHTML: "<p>Read only</p>",
    });

    expect(controller.isReadonly()).toBe(true);
    expect(element.contentEditable).toBe("false");
    expect(element.getAttribute("aria-readonly")).toBe("true");
    expect(controller.getText()).toBe("Read only");

    // The host can still supply content in readonly mode.
    controller.setHTML("<p>Host supplied</p>");
    expect(controller.getText()).toBe("Host supplied");
  });

  test("reports snapshots through onChange", () => {
    const snapshots: EditorSnapshot[] = [];
    const { controller } = mount({
      initialHTML: "<p>Seed</p>",
      onChange: (snapshot) => snapshots.push(snapshot),
    });

    expect(snapshots.length).toBeGreaterThan(0);
    controller.setHTML("<p>Updated</p>");
    expect(snapshots.at(-1)).toEqual({
      html: expect.stringContaining("Updated"),
      text: "Updated",
    });
  });

  test("setText seeds multi-line text synchronously", () => {
    const { controller } = mount();

    controller.setText("First line\nSecond line");
    expect(controller.getText()).toContain("First line");
    expect(controller.getText()).toContain("Second line");
  });

  test("referencePlugin inserts, serializes, restores, and relabels inline references", () => {
    const { controller, element } = mount({ plugins: [referencePlugin] });

    controller.setText("Progress on ");
    insertReference(controller, {
      kind: "objective",
      id: "obj-1",
      label: "Launch v2",
    });
    insertReference(controller, {
      kind: "keyResult",
      id: "obj-1/kr-2",
      label: "95% test coverage",
    });

    expect(getReferences(controller)).toEqual([
      { kind: "objective", id: "obj-1", label: "Launch v2" },
      { kind: "keyResult", id: "obj-1/kr-2", label: "95% test coverage" },
    ]);

    const chip = element.querySelector('[data-editor-ref="true"][data-ref-id="obj-1"]');
    expect(chip).not.toBeNull();
    expect(chip?.getAttribute("data-ref-kind")).toBe("objective");
    expect(chip?.textContent).toBe("Launch v2");

    const html = controller.getHTML();
    expect(html).toContain('data-ref-kind="objective"');
    expect(html).toContain('data-ref-id="obj-1/kr-2"');

    // Round-trip HTML into a second editor instance with referencePlugin enabled.
    const second = mount({ plugins: [referencePlugin], initialHTML: html });
    expect(getReferences(second.controller)).toEqual([
      { kind: "objective", id: "obj-1", label: "Launch v2" },
      { kind: "keyResult", id: "obj-1/kr-2", label: "95% test coverage" },
    ]);

    updateReferenceLabels(second.controller, (ref) => (ref.id === "obj-1" ? "Launch v2.1" : null));
    expect(getReferences(second.controller)).toEqual([
      { kind: "objective", id: "obj-1", label: "Launch v2.1" },
      { kind: "keyResult", id: "obj-1/kr-2", label: "95% test coverage" },
    ]);
  });

  test("referencePlugin ignores insertReference in readonly mode", () => {
    const { controller } = mount({ readonly: true, plugins: [referencePlugin] });

    insertReference(controller, { kind: "objective", id: "obj-1", label: "Ignored" });
    expect(getReferences(controller)).toEqual([]);
  });
});
