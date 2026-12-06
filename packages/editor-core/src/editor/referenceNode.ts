import {
  $applyNodeReplacement,
  $getRoot,
  TextNode,
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  type EditorConfig,
  type LexicalNode,
  type NodeKey,
  type SerializedTextNode,
  type Spread,
} from "lexical";
import type { EditorReference } from "../types";

export type SerializedReferenceNode = Spread<
  {
    refKind: string;
    refId: string;
  },
  SerializedTextNode
>;

function convertReferenceElement(domNode: HTMLElement): DOMConversionOutput | null {
  const kind = domNode.getAttribute("data-ref-kind");
  const id = domNode.getAttribute("data-ref-id");
  if (!kind || !id) return null;
  const label = domNode.textContent ?? "";
  return { node: $createReferenceNode({ kind, id, label }) };
}

/**
 * Atomic inline token node representing a domain-agnostic entity reference.
 * Renders `<span data-editor-ref="true" data-ref-kind="..." data-ref-id="...">`
 * so host apps can style chips with CSS Modules and design tokens.
 */
export class ReferenceNode extends TextNode {
  __refKind: string;
  __refId: string;

  static getType(): string {
    return "editor-reference";
  }

  static clone(node: ReferenceNode): ReferenceNode {
    return new ReferenceNode(node.__refKind, node.__refId, node.__text, node.__key);
  }

  static importJSON(serialized: SerializedReferenceNode): ReferenceNode {
    const node = $createReferenceNode({
      kind: serialized.refKind,
      id: serialized.refId,
      label: serialized.text,
    });
    node.setFormat(serialized.format);
    node.setStyle(serialized.style);
    return node;
  }

  static importDOM(): DOMConversionMap | null {
    return {
      span: (domNode: HTMLElement) => {
        if (!domNode.hasAttribute("data-ref-kind") || !domNode.hasAttribute("data-ref-id")) {
          return null;
        }
        return {
          conversion: convertReferenceElement,
          priority: 2,
        };
      },
    };
  }

  constructor(kind: string, id: string, label: string, key?: NodeKey) {
    super(label, key);
    this.__refKind = kind;
    this.__refId = id;
  }

  getReference(): EditorReference {
    return {
      kind: this.__refKind,
      id: this.__refId,
      label: this.getTextContent(),
    };
  }

  createDOM(config: EditorConfig): HTMLElement {
    const dom = super.createDOM(config);
    dom.setAttribute("data-editor-ref", "true");
    dom.setAttribute("data-ref-kind", this.__refKind);
    dom.setAttribute("data-ref-id", this.__refId);
    return dom;
  }

  updateDOM(prevNode: this, dom: HTMLElement, config: EditorConfig): boolean {
    const changed = super.updateDOM(prevNode, dom, config);
    if (prevNode.__refKind !== this.__refKind) {
      dom.setAttribute("data-ref-kind", this.__refKind);
    }
    if (prevNode.__refId !== this.__refId) {
      dom.setAttribute("data-ref-id", this.__refId);
    }
    return changed;
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement("span");
    element.setAttribute("data-editor-ref", "true");
    element.setAttribute("data-ref-kind", this.__refKind);
    element.setAttribute("data-ref-id", this.__refId);
    element.textContent = this.getTextContent();
    return { element };
  }

  exportJSON(): SerializedReferenceNode {
    return {
      ...super.exportJSON(),
      type: ReferenceNode.getType(),
      version: 1,
      refKind: this.__refKind,
      refId: this.__refId,
    };
  }

  isTextEntity(): true {
    return true;
  }

  canInsertTextBefore(): boolean {
    return false;
  }

  canInsertTextAfter(): boolean {
    return false;
  }
}

export function $createReferenceNode(reference: EditorReference): ReferenceNode {
  const node = new ReferenceNode(reference.kind, reference.id, reference.label);
  node.setMode("token");
  return $applyNodeReplacement(node);
}

export function $isReferenceNode(node: LexicalNode | null | undefined): node is ReferenceNode {
  return node instanceof ReferenceNode;
}

/** Walks the current Lexical tree and returns every `ReferenceNode` in document order. */
export function $collectReferenceNodes(): ReferenceNode[] {
  const result: ReferenceNode[] = [];
  function visit(node: LexicalNode): void {
    if ($isReferenceNode(node)) {
      result.push(node);
      return;
    }
    if ("getChildren" in node && typeof node.getChildren === "function") {
      for (const child of (node as { getChildren: () => LexicalNode[] }).getChildren()) {
        visit(child);
      }
    }
  }
  visit($getRoot());
  return result;
}
