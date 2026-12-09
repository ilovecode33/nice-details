import { escapeHtml } from "../sanitize";
import { estimateTextWidth, layoutMermaidFlowchart } from "./layout";
import { parseMermaidFlowchart } from "./parse";
import type { FlowEdge, FlowLayout, PositionedNode, PositionedSubgraph } from "./types";

function hashString(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function nodeColors(node: PositionedNode): {
  fill: string;
  stroke: string;
  strokeWidth: number;
  strokeDasharray?: string;
  titleColor: string;
  subtitleColor: string;
  subtitleOpacity?: number;
} {
  if (node.tone === "primary") {
    return {
      fill: "var(--accent, #b23a0a)",
      stroke: "var(--accent, #b23a0a)",
      strokeWidth: 1.5,
      titleColor: "var(--accent-ink, #ffffff)",
      subtitleColor: "var(--accent-ink, #ffffff)",
      subtitleOpacity: 0.88,
    };
  }
  if (node.tone === "accent") {
    return {
      fill: "var(--accent-soft, rgba(178, 58, 10, 0.12))",
      stroke: "var(--accent, #b23a0a)",
      strokeWidth: 1.5,
      titleColor: "var(--text, #15171c)",
      subtitleColor: "var(--text-dim, #5a6270)",
    };
  }
  if (node.tone === "muted") {
    return {
      fill: "var(--bg-elevated-2, #f7f8fa)",
      stroke: "var(--border-strong, rgba(0, 0, 0, 0.16))",
      strokeWidth: 1.25,
      strokeDasharray: "5 4",
      titleColor: "var(--text-dim, #5a6270)",
      subtitleColor: "var(--text-dim, #5a6270)",
    };
  }
  return {
    fill: "var(--bg-elevated, #ffffff)",
    stroke: "var(--border-strong, rgba(0, 0, 0, 0.16))",
    strokeWidth: 1.25,
    titleColor: "var(--text, #15171c)",
    subtitleColor: "var(--text-dim, #5a6270)",
  };
}

function renderSubgraphFrame(group: PositionedSubgraph): string {
  return `<rect data-md-mermaid-subgraph="${escapeHtml(group.id)}" x="${group.x}" y="${group.y}" width="${group.width}" height="${group.height}" rx="14" ry="14" fill="var(--accent-tint, rgba(178, 58, 10, 0.08))" stroke="var(--accent-soft, rgba(178, 58, 10, 0.24))" stroke-width="1.25" />`;
}

function renderSubgraphLabel(group: PositionedSubgraph): string {
  const pillWidth = Math.max(64, estimateTextWidth(group.title) + 20);
  const pillHeight = 22;
  const pillX = group.x + 12;
  const pillY = group.y - pillHeight / 2;
  return [
    `<g data-md-mermaid-subgraph-label="${escapeHtml(group.id)}">`,
    `<rect x="${pillX}" y="${pillY}" width="${pillWidth}" height="${pillHeight}" rx="11" ry="11" fill="var(--bg-elevated, #ffffff)" stroke="var(--accent-soft, rgba(178, 58, 10, 0.24))" stroke-width="1.25" />`,
    `<text x="${pillX + pillWidth / 2}" y="${group.y}" text-anchor="middle" dominant-baseline="central" fill="var(--accent, #b23a0a)" font-size="11" font-weight="650" letter-spacing="0.02em">${escapeHtml(group.title)}</text>`,
    `</g>`,
  ].join("");
}

function renderNodeShape(node: PositionedNode): string {
  const colors = nodeColors(node);
  const dash = colors.strokeDasharray ? ` stroke-dasharray="${colors.strokeDasharray}"` : "";
  const common = `fill="${colors.fill}" stroke="${colors.stroke}" stroke-width="${colors.strokeWidth}"${dash}`;

  if (node.shape === "diamond") {
    const cx = node.x + node.width / 2;
    const cy = node.y + node.height / 2;
    const points = `${cx},${node.y} ${node.x + node.width},${cy} ${cx},${node.y + node.height} ${node.x},${cy}`;
    return `<polygon points="${points}" ${common} />`;
  }
  if (node.shape === "circle") {
    const cx = node.x + node.width / 2;
    const cy = node.y + node.height / 2;
    const r = node.width / 2;
    return `<circle cx="${cx}" cy="${cy}" r="${r}" ${common} />`;
  }
  if (node.shape === "subroutine") {
    return [
      `<rect x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}" rx="10" ry="10" ${common} />`,
      `<line x1="${node.x + 10}" y1="${node.y}" x2="${node.x + 10}" y2="${node.y + node.height}" stroke="${colors.stroke}" stroke-width="1" />`,
      `<line x1="${node.x + node.width - 10}" y1="${node.y}" x2="${node.x + node.width - 10}" y2="${node.y + node.height}" stroke="${colors.stroke}" stroke-width="1" />`,
    ].join("");
  }

  const radius = node.shape === "stadium" ? node.height / 2 : node.shape === "rounded" ? 14 : 10;
  return `<rect x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}" rx="${radius}" ry="${radius}" ${common} />`;
}

function renderNode(node: PositionedNode): string {
  const colors = nodeColors(node);
  const cx = node.x + node.width / 2;
  const lineHeight = 19;
  const blockHeight = (node.lines.length - 1) * lineHeight;
  const startY = node.y + node.height / 2 - blockHeight / 2;

  const textLines = node.lines
    .map((line, index) => {
      const y = startY + index * lineHeight;
      const isPrimaryLine = index === 0;
      const fontSize = isPrimaryLine ? 13 : 11.5;
      const fontWeight = isPrimaryLine ? 600 : 450;
      const fill = isPrimaryLine ? colors.titleColor : colors.subtitleColor;
      const opacity =
        !isPrimaryLine && colors.subtitleOpacity !== undefined
          ? ` opacity="${colors.subtitleOpacity}"`
          : "";
      return `<text x="${cx}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${fill}" font-size="${fontSize}" font-weight="${fontWeight}"${opacity}>${escapeHtml(line)}</text>`;
    })
    .join("");

  return `<g data-md-mermaid-node="${escapeHtml(node.id)}" data-tone="${node.tone}">${renderNodeShape(node)}${textLines}</g>`;
}

function edgePath(
  from: PositionedNode,
  to: PositionedNode,
  horizontal: boolean,
): { d: string; labelX: number; labelY: number } {
  if (!horizontal) {
    const down = to.y >= from.y;
    const x1 = from.x + from.width / 2;
    const y1 = down ? from.y + from.height : from.y;
    const x2 = to.x + to.width / 2;
    const y2 = down ? to.y : to.y + to.height;
    const midY = (y1 + y2) / 2;
    return {
      d: `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`,
      labelX: (x1 + x2) / 2,
      labelY: midY,
    };
  }

  const right = to.x >= from.x;
  const x1 = right ? from.x + from.width : from.x;
  const y1 = from.y + from.height / 2;
  const x2 = right ? to.x : to.x + to.width;
  const y2 = to.y + to.height / 2;
  const midX = (x1 + x2) / 2;
  return {
    d: `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`,
    labelX: midX,
    labelY: (y1 + y2) / 2,
  };
}

function renderEdge(
  edge: FlowEdge,
  nodeMap: Map<string, PositionedNode>,
  horizontal: boolean,
  markerId: string,
): string {
  const from = nodeMap.get(edge.from);
  const to = nodeMap.get(edge.to);
  if (!from || !to) return "";

  const { d, labelX, labelY } = edgePath(from, to, horizontal);
  const strokeWidth = edge.style === "thick" ? 2.4 : 1.5;
  const dash = edge.style === "dashed" ? ' stroke-dasharray="5 4"' : "";
  const marker = edge.style === "line" ? "" : ` marker-end="url(#${markerId})"`;

  let labelSvg = "";
  if (edge.label) {
    const labelWidth = Math.max(44, estimateTextWidth(edge.label) + 16);
    const labelHeight = 22;
    labelSvg = [
      `<rect x="${labelX - labelWidth / 2}" y="${labelY - labelHeight / 2}" width="${labelWidth}" height="${labelHeight}" rx="11" ry="11" fill="var(--bg-elevated, #ffffff)" stroke="var(--border, rgba(0, 0, 0, 0.09))" stroke-width="1" />`,
      `<text x="${labelX}" y="${labelY}" text-anchor="middle" dominant-baseline="central" fill="var(--text-dim, #5a6270)" font-size="11" font-weight="500">${escapeHtml(edge.label)}</text>`,
    ].join("");
  }

  return [
    `<g data-md-mermaid-edge="${escapeHtml(edge.from)}->${escapeHtml(edge.to)}">`,
    `<path d="${d}" fill="none" stroke="var(--accent, #b23a0a)" stroke-width="${strokeWidth}" stroke-linecap="round"${dash}${marker} />`,
    labelSvg,
    `</g>`,
  ].join("");
}

function renderLayoutToSvg(layout: FlowLayout, markerId: string): string {
  const horizontal = layout.direction === "LR" || layout.direction === "RL";
  const nodeMap = new Map(layout.nodes.map((node) => [node.id, node]));
  const ariaLabel = layout.nodes.map((node) => node.lines[0]).join(" → ");

  const subgraphsSvg = layout.subgraphs.map(renderSubgraphFrame).join("");
  const subgraphLabelsSvg = layout.subgraphs.map(renderSubgraphLabel).join("");
  const edgesSvg = layout.edges
    .map((edge) => renderEdge(edge, nodeMap, horizontal, markerId))
    .join("");
  const nodesSvg = layout.nodes.map(renderNode).join("");

  return [
    `<figure class="md-mermaid" data-md-mermaid="flowchart">`,
    `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(ariaLabel)}" viewBox="0 0 ${layout.width} ${layout.height}" width="${layout.width}" height="${layout.height}" style="display:block;width:100%;max-width:${layout.width}px;height:auto;margin:0 auto;font-family:var(--font-sans,system-ui,-apple-system,sans-serif)">`,
    `<defs>`,
    `<marker id="${markerId}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">`,
    `<path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--accent, #b23a0a)" />`,
    `</marker>`,
    `</defs>`,
    subgraphsSvg,
    edgesSvg,
    subgraphLabelsSvg,
    nodesSvg,
    `</svg>`,
    `</figure>`,
  ].join("");
}

/**
 * Renders a Mermaid flowchart block to theme-reactive inline SVG HTML.
 * Returns `null` when the input is not a supported flowchart.
 */
export function renderMermaidFlowchart(source: string): string | null {
  const graph = parseMermaidFlowchart(source);
  if (!graph) return null;
  const layout = layoutMermaidFlowchart(graph);
  const markerId = `md-mermaid-arrow-${hashString(source)}`;
  return renderLayoutToSvg(layout, markerId);
}
