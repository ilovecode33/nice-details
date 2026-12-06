import type { ReactElement } from "react";
import {
  $applyNodeReplacement,
  $getRoot,
  DecoratorNode,
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
} from "lexical";
import type { EditorReference } from "../types";
import { ReferenceChip } from "./ReferenceChip";

export type SerializedReactReferenceNode = Spread<
  {
    refKind: string;
    refId: string;
    label: string;
  },
  SerializedLexicalNode
>;

function convertReferenceElement(domNode: HTMLElement): DOMConversionOutput | null {
  const kind = domNode.getAttribute("data-ref-kind");
  const id = domNode.getAttribute("data-ref-id");
  if (!kind || !id) return null;
  const label = domNode.textContent ?? "";
  return { node: $createReactReferenceNode({ kind, id, label }) };
}

/**
 * Inline `DecoratorNode` representing a domain-agnostic entity reference.
 * Renders inside a `contenteditable="false"` wrapper so the browser caret can
 * never enter the chip; arrow keys step over it and Backspace deletes it whole.
 */
export class ReactReferenceNode extends DecoratorNode<ReactElement> {
  __refKind: string;
  __refId: string;
  __label: string;

  static getType(): string {
    return "editor-reference";
  }

  static clone(node: ReactReferenceNode): ReactReferenceNode {
    return new ReactReferenceNode(node.__refKind, node.__refId, node.__label, node.__key);
  }

  static importJSON(serialized: SerializedReactReferenceNode): ReactReferenceNode {
    return $createReactReferenceNode({
      kind: serialized.refKind,
      id: serialized.refId,
      label: serialized.label,
    });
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
    super(key);
    this.__refKind = kind;
    this.__refId = id;
    this.__label = label;
  }

  isInline(): true {
    return true;
  }

  isKeyboardSelectable(): true {
    return true;
  }

  getReference(): EditorReference {
    return {
      kind: this.__refKind,
      id: this.__refId,
      label: this.__label,
    };
  }

  setLabel(label: string): void {
    const writable = this.getWritable();
    writable.__label = label;
  }

  getTextContent(): string {
    return this.__label;
  }

  createDOM(): HTMLElement {
    const span = document.createElement("span");
    span.setAttribute("data-editor-ref-wrap", "true");
    span.contentEditable = "false";
    return span;
  }

  updateDOM(): false {
    return false;
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement("span");
    element.setAttribute("data-editor-ref", "true");
    element.setAttribute("data-ref-kind", this.__refKind);
    element.setAttribute("data-ref-id", this.__refId);
    element.textContent = this.__label;
    return { element };
  }

  exportJSON(): SerializedReactReferenceNode {
    return {
      type: ReactReferenceNode.getType(),
      version: 1,
      refKind: this.__refKind,
      refId: this.__refId,
      label: this.__label,
    };
  }

  decorate(): ReactElement {
    return (
      <ReferenceChip
        nodeKey={this.__key}
        kind={this.__refKind}
        id={this.__refId}
        label={this.__label}
      />
    );
  }
}

export function $createReactReferenceNode(reference: EditorReference): ReactReferenceNode {
  return $applyNodeReplacement(
    new ReactReferenceNode(reference.kind, reference.id, reference.label),
  );
}

export function $isReactReferenceNode(
  node: LexicalNode | null | undefined,
): node is ReactReferenceNode {
  return node instanceof ReactReferenceNode;
}

/** Collects every `ReactReferenceNode` in document order. */
export function $collectReactReferenceNodes(): ReactReferenceNode[] {
  const result: ReactReferenceNode[] = [];
  function visit(node: LexicalNode): void {
    if ($isReactReferenceNode(node)) {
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
