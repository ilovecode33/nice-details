import type {
  FlowDirection,
  FlowEdge,
  FlowEdgeStyle,
  FlowGraph,
  FlowNode,
  FlowNodeShape,
  FlowNodeTone,
  FlowSubgraph,
} from "./types";

const HEADER_PATTERN = /^(?:flowchart|graph)\s+(TD|TB|BT|LR|RL)\b/i;
const SUBGRAPH_PATTERN = /^subgraph\s+(.+)$/i;
const CLASS_ASSIGN_PATTERN = /^class\s+([^\s]+)\s+([a-zA-Z0-9_-]+)\s*$/i;
const TONE_NAMES = new Set<FlowNodeTone>(["default", "accent", "primary", "muted"]);

interface ParsedToken {
  id: string;
  label?: string;
  shape?: FlowNodeShape;
  tone?: FlowNodeTone;
}

interface ParsedEdgeOp {
  style: FlowEdgeStyle;
  label?: string;
  nextIndex: number;
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function splitLines(label: string): string[] {
  const lines = label
    .split(/<br\s*\/?>|\\n|\n/gi)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : [label];
}

function normalizeTone(raw: string | undefined): FlowNodeTone | undefined {
  if (!raw) return undefined;
  const lowered = raw.toLowerCase() as FlowNodeTone;
  return TONE_NAMES.has(lowered) ? lowered : undefined;
}

function splitStatements(raw: string): string[] {
  const lines = raw.split(/\r?\n/);
  const result: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("%%")) continue;
    let current = "";
    let quote: '"' | "'" | null = null;
    for (let i = 0; i < trimmed.length; i += 1) {
      const ch = trimmed[i];
      if ((ch === '"' || ch === "'") && trimmed[i - 1] !== "\\") {
        quote = quote === ch ? null : (quote ?? ch);
        current += ch;
      } else if (ch === ";" && !quote) {
        if (current.trim()) result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    if (current.trim()) result.push(current.trim());
  }
  return result;
}

function findMatchingCloser(text: string, start: number, close: string): number {
  let quote: '"' | "'" | null = null;
  for (let i = start; i <= text.length - close.length; i += 1) {
    const ch = text[i];
    if ((ch === '"' || ch === "'") && text[i - 1] !== "\\") {
      quote = quote === ch ? null : (quote ?? ch);
      continue;
    }
    if (!quote && text.startsWith(close, i)) {
      return i;
    }
  }
  return -1;
}

function readNodeToken(
  line: string,
  start: number,
): { token: ParsedToken; nextIndex: number } | null {
  let i = start;
  while (i < line.length && /\s/.test(line[i])) i += 1;
  const idMatch = /^[A-Za-z0-9_-]+/.exec(line.slice(i));
  if (!idMatch) return null;

  const id = idMatch[0];
  i += id.length;

  let shape: FlowNodeShape | undefined;
  let label: string | undefined;

  const delimiters: Array<{ open: string; close: string; shape: FlowNodeShape }> = [
    { open: "([", close: "])", shape: "stadium" },
    { open: "((", close: "))", shape: "circle" },
    { open: "[[", close: "]]", shape: "subroutine" },
    { open: "{{", close: "}}", shape: "diamond" },
    { open: "[", close: "]", shape: "rect" },
    { open: "(", close: ")", shape: "rounded" },
    { open: "{", close: "}", shape: "diamond" },
  ];

  for (const delim of delimiters) {
    if (line.startsWith(delim.open, i)) {
      const end = findMatchingCloser(line, i + delim.open.length, delim.close);
      if (end !== -1) {
        label = unquote(line.slice(i + delim.open.length, end));
        shape = delim.shape;
        i = end + delim.close.length;
      }
      break;
    }
  }

  let tone: FlowNodeTone | undefined;
  if (line.startsWith(":::", i)) {
    const classMatch = /^:::([A-Za-z0-9_-]+)/.exec(line.slice(i));
    if (classMatch) {
      tone = normalizeTone(classMatch[1]);
      i += classMatch[0].length;
    }
  }

  return { token: { id, label, shape, tone }, nextIndex: i };
}

function readEdgeOp(line: string, start: number): ParsedEdgeOp | null {
  let i = start;
  while (i < line.length && /\s/.test(line[i])) i += 1;
  const rest = line.slice(i);

  const patterns: Array<{ regex: RegExp; style: FlowEdgeStyle }> = [
    { regex: /^-\.->\s*\|([^|]+)\|/, style: "dashed" },
    { regex: /^-\.\s+([^.\n]+?)\s+\.->/, style: "dashed" },
    { regex: /^-\.->/, style: "dashed" },
    { regex: /^==>\s*\|([^|]+)\|/, style: "thick" },
    { regex: /^==\s+([^=\n]+?)\s+==>/, style: "thick" },
    { regex: /^==>/, style: "thick" },
    { regex: /^-->\s*\|([^|]+)\|/, style: "solid" },
    { regex: /^--\s+([^-\n]+?)\s+-->/, style: "solid" },
    { regex: /^-->/, style: "solid" },
    { regex: /^---\s*\|([^|]+)\|/, style: "line" },
    { regex: /^--\s+([^-\n]+?)\s+---/, style: "line" },
    { regex: /^---/, style: "line" },
  ];

  for (const { regex, style } of patterns) {
    const match = regex.exec(rest);
    if (match) {
      return {
        style,
        label: match[1] ? unquote(match[1]) : undefined,
        nextIndex: i + match[0].length,
      };
    }
  }

  return null;
}

function parseSubgraphHeader(spec: string, index: number): { id: string; title: string } {
  const bracketed = /^([A-Za-z0-9_-]+)\s*\[(.+)\]$/.exec(spec.trim());
  if (bracketed) {
    return { id: bracketed[1], title: unquote(bracketed[2]) };
  }
  const title = unquote(spec);
  return { id: `subgraph-${index}`, title };
}

/**
 * Parses a Mermaid `flowchart` / `graph` block into a structured `FlowGraph`.
 * Returns `null` when the block is not a supported flowchart.
 */
export function parseMermaidFlowchart(source: string): FlowGraph | null {
  const statements = splitStatements(source);
  if (statements.length === 0) return null;

  const headerMatch = HEADER_PATTERN.exec(statements[0]);
  if (!headerMatch) return null;
  const direction = headerMatch[1].toUpperCase() as FlowDirection;

  const nodeMap = new Map<string, FlowNode>();
  const edges: FlowEdge[] = [];
  const subgraphs: FlowSubgraph[] = [];
  const activeSubgraphs: FlowSubgraph[] = [];

  function registerNode(token: ParsedToken): FlowNode {
    const existing = nodeMap.get(token.id);
    if (existing) {
      if (token.label !== undefined) {
        existing.label = token.label;
        existing.lines = splitLines(token.label);
      }
      if (token.shape !== undefined) existing.shape = token.shape;
      if (token.tone !== undefined) existing.tone = token.tone;
      for (const group of activeSubgraphs) {
        if (!group.nodeIds.includes(existing.id)) group.nodeIds.push(existing.id);
      }
      return existing;
    }

    const label = token.label ?? token.id;
    const node: FlowNode = {
      id: token.id,
      label,
      lines: splitLines(label),
      shape: token.shape ?? "rect",
      tone: token.tone ?? "default",
    };
    nodeMap.set(node.id, node);
    for (const group of activeSubgraphs) {
      group.nodeIds.push(node.id);
    }
    return node;
  }

  for (let s = 1; s < statements.length; s += 1) {
    const stmt = statements[s];
    if (/^classDef\b/i.test(stmt) || /^style\b/i.test(stmt) || /^linkStyle\b/i.test(stmt)) {
      continue;
    }
    if (/^end$/i.test(stmt)) {
      activeSubgraphs.pop();
      continue;
    }
    const subMatch = SUBGRAPH_PATTERN.exec(stmt);
    if (subMatch) {
      const { id, title } = parseSubgraphHeader(subMatch[1], subgraphs.length + 1);
      const group: FlowSubgraph = { id, title, nodeIds: [] };
      subgraphs.push(group);
      activeSubgraphs.push(group);
      continue;
    }
    const classMatch = CLASS_ASSIGN_PATTERN.exec(stmt);
    if (classMatch) {
      const tone = normalizeTone(classMatch[2]);
      if (tone) {
        for (const id of classMatch[1].split(",").map((part) => part.trim())) {
          const node = nodeMap.get(id);
          if (node) node.tone = tone;
        }
      }
      continue;
    }

    const first = readNodeToken(stmt, 0);
    if (!first) continue;
    let prevNode = registerNode(first.token);
    let cursor = first.nextIndex;

    while (cursor < stmt.length) {
      const op = readEdgeOp(stmt, cursor);
      if (!op) break;
      const next = readNodeToken(stmt, op.nextIndex);
      if (!next) break;
      const nextNode = registerNode(next.token);
      edges.push({
        from: prevNode.id,
        to: nextNode.id,
        label: op.label,
        style: op.style,
      });
      prevNode = nextNode;
      cursor = next.nextIndex;
    }
  }

  const nodes = [...nodeMap.values()];
  if (nodes.length === 0) return null;

  return {
    direction,
    nodes,
    edges,
    subgraphs: subgraphs.filter((group) => group.nodeIds.length > 0),
  };
}
