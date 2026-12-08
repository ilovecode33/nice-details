import type { FlowGraph, FlowLayout, FlowNode, PositionedNode, PositionedSubgraph } from "./types";

const OUTER_PADDING = 24;
const VERTICAL_RANK_GAP = 60;
const VERTICAL_SIBLING_GAP = 24;
const HORIZONTAL_RANK_GAP = 72;
const HORIZONTAL_SIBLING_GAP = 22;
const SUBGRAPH_PAD_X = 16;
const SUBGRAPH_PAD_TOP = 34;
const SUBGRAPH_PAD_BOTTOM = 16;

function estimateCharWidth(codePoint: number): number {
  if (
    (codePoint >= 0x2e80 && codePoint <= 0x9fff) ||
    (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
    (codePoint >= 0xff00 && codePoint <= 0xffef)
  ) {
    return 13.5;
  }
  const ch = String.fromCodePoint(codePoint);
  if ("il1.,:;|! ".includes(ch)) return 4.5;
  if ("MW@%&#".includes(ch)) return 10.5;
  if (/[A-Z]/.test(ch)) return 8.6;
  return 7.6;
}

export function estimateTextWidth(text: string): number {
  let width = 0;
  for (const ch of text) {
    width += estimateCharWidth(ch.codePointAt(0) ?? 32);
  }
  return Math.ceil(width);
}

function measureNode(node: FlowNode): { width: number; height: number } {
  const maxLineWidth = Math.max(...node.lines.map((line) => estimateTextWidth(line)), 48);
  const lineHeight = 20;
  const textHeight = node.lines.length * lineHeight;

  if (node.shape === "diamond") {
    return {
      width: Math.max(140, maxLineWidth + 56),
      height: Math.max(66, textHeight + 40),
    };
  }
  if (node.shape === "circle") {
    const diameter = Math.max(76, maxLineWidth + 32, textHeight + 32);
    return { width: diameter, height: diameter };
  }

  return {
    width: Math.min(300, Math.max(124, maxLineWidth + 36)),
    height: Math.max(46, textHeight + 24),
  };
}

function assignRanks(graph: FlowGraph): Map<string, number> {
  const rank = new Map<string, number>();
  for (const node of graph.nodes) rank.set(node.id, 0);

  // Relax longest-path ranks with bounded passes so cyclic graphs never loop infinitely.
  const maxPasses = graph.nodes.length;
  for (let pass = 0; pass < maxPasses; pass += 1) {
    let changed = false;
    for (const edge of graph.edges) {
      if (edge.from === edge.to) continue;
      const fromRank = rank.get(edge.from) ?? 0;
      const toRank = rank.get(edge.to) ?? 0;
      if (fromRank + 1 > toRank) {
        rank.set(edge.to, fromRank + 1);
        changed = true;
      }
    }
    if (!changed) break;
  }

  return rank;
}

/** Computes a deterministic layered layout for a parsed Mermaid flowchart. */
export function layoutMermaidFlowchart(graph: FlowGraph): FlowLayout {
  const ranks = assignRanks(graph);
  const maxRank = Math.max(...ranks.values(), 0);
  const horizontal = graph.direction === "LR" || graph.direction === "RL";
  const reversed = graph.direction === "BT" || graph.direction === "RL";

  const buckets: FlowNode[][] = Array.from({ length: maxRank + 1 }, () => []);
  for (const node of graph.nodes) {
    buckets[ranks.get(node.id) ?? 0].push(node);
  }

  // Order nodes inside each rank by predecessor average index to reduce crossings.
  const orderIndex = new Map<string, number>();
  buckets[0].forEach((node, idx) => orderIndex.set(node.id, idx));

  const incoming = new Map<string, string[]>();
  for (const edge of graph.edges) {
    const list = incoming.get(edge.to) ?? [];
    list.push(edge.from);
    incoming.set(edge.to, list);
  }

  for (let r = 1; r < buckets.length; r += 1) {
    buckets[r].sort((left, right) => {
      const avg = (id: string) => {
        const preds = incoming.get(id) ?? [];
        if (preds.length === 0) return Number.MAX_SAFE_INTEGER;
        const sum = preds.reduce((acc, pred) => acc + (orderIndex.get(pred) ?? 0), 0);
        return sum / preds.length;
      };
      return avg(left.id) - avg(right.id);
    });
    buckets[r].forEach((node, idx) => orderIndex.set(node.id, idx));
  }

  const orderedBuckets = reversed ? [...buckets].reverse() : buckets;
  const sizes = new Map(graph.nodes.map((node) => [node.id, measureNode(node)]));

  const positioned: PositionedNode[] = [];

  if (!horizontal) {
    const rankHeights = orderedBuckets.map((bucket) =>
      Math.max(...bucket.map((node) => sizes.get(node.id)!.height), 48),
    );
    const rankWidths = orderedBuckets.map((bucket) =>
      bucket.reduce(
        (total, node, idx) =>
          total + sizes.get(node.id)!.width + (idx > 0 ? VERTICAL_SIBLING_GAP : 0),
        0,
      ),
    );
    const maxBandWidth = Math.max(...rankWidths, 180);

    let y = OUTER_PADDING;
    orderedBuckets.forEach((bucket, rIndex) => {
      const bandWidth = rankWidths[rIndex];
      const bandHeight = rankHeights[rIndex];
      let x = OUTER_PADDING + (maxBandWidth - bandWidth) / 2;
      bucket.forEach((node, oIndex) => {
        const size = sizes.get(node.id)!;
        positioned.push({
          ...node,
          x,
          y: y + (bandHeight - size.height) / 2,
          width: size.width,
          height: size.height,
          rank: rIndex,
          order: oIndex,
        });
        x += size.width + VERTICAL_SIBLING_GAP;
      });
      y += bandHeight + VERTICAL_RANK_GAP;
    });
  } else {
    const rankWidths = orderedBuckets.map((bucket) =>
      Math.max(...bucket.map((node) => sizes.get(node.id)!.width), 124),
    );
    const rankHeights = orderedBuckets.map((bucket) =>
      bucket.reduce(
        (total, node, idx) =>
          total + sizes.get(node.id)!.height + (idx > 0 ? HORIZONTAL_SIBLING_GAP : 0),
        0,
      ),
    );
    const maxBandHeight = Math.max(...rankHeights, 100);

    let x = OUTER_PADDING;
    orderedBuckets.forEach((bucket, rIndex) => {
      const bandWidth = rankWidths[rIndex];
      const bandHeight = rankHeights[rIndex];
      let y = OUTER_PADDING + (maxBandHeight - bandHeight) / 2;
      bucket.forEach((node, oIndex) => {
        const size = sizes.get(node.id)!;
        positioned.push({
          ...node,
          x: x + (bandWidth - size.width) / 2,
          y,
          width: size.width,
          height: size.height,
          rank: rIndex,
          order: oIndex,
        });
        y += size.height + HORIZONTAL_SIBLING_GAP;
      });
      x += bandWidth + HORIZONTAL_RANK_GAP;
    });
  }

  const byId = new Map(positioned.map((node) => [node.id, node]));
  const subgraphs: PositionedSubgraph[] = [];
  for (const group of graph.subgraphs) {
    const members = group.nodeIds
      .map((id) => byId.get(id))
      .filter((node): node is PositionedNode => Boolean(node));
    if (members.length === 0) continue;
    const minX = Math.min(...members.map((node) => node.x));
    const minY = Math.min(...members.map((node) => node.y));
    const maxX = Math.max(...members.map((node) => node.x + node.width));
    const maxY = Math.max(...members.map((node) => node.y + node.height));
    const titleWidth = estimateTextWidth(group.title) + SUBGRAPH_PAD_X * 2;
    const rawWidth = maxX - minX + SUBGRAPH_PAD_X * 2;
    const width = Math.max(rawWidth, titleWidth);
    const x = minX - SUBGRAPH_PAD_X - (width - rawWidth) / 2;
    subgraphs.push({
      id: group.id,
      title: group.title,
      x,
      y: minY - SUBGRAPH_PAD_TOP,
      width,
      height: maxY - minY + SUBGRAPH_PAD_TOP + SUBGRAPH_PAD_BOTTOM,
    });
  }

  // Normalize coordinates so everything (including subgraph headers) stays inside OUTER_PADDING.
  const allMinX = Math.min(
    ...positioned.map((node) => node.x),
    ...subgraphs.map((group) => group.x),
  );
  const allMinY = Math.min(
    ...positioned.map((node) => node.y),
    ...subgraphs.map((group) => group.y),
  );
  const shiftX = OUTER_PADDING - allMinX;
  const shiftY = OUTER_PADDING - allMinY;

  for (const node of positioned) {
    node.x += shiftX;
    node.y += shiftY;
  }
  for (const group of subgraphs) {
    group.x += shiftX;
    group.y += shiftY;
  }

  const maxX = Math.max(
    ...positioned.map((node) => node.x + node.width),
    ...subgraphs.map((group) => group.x + group.width),
  );
  const maxY = Math.max(
    ...positioned.map((node) => node.y + node.height),
    ...subgraphs.map((group) => group.y + group.height),
  );

  return {
    width: Math.ceil(maxX + OUTER_PADDING),
    height: Math.ceil(maxY + OUTER_PADDING),
    direction: graph.direction,
    nodes: positioned,
    edges: graph.edges,
    subgraphs,
  };
}
