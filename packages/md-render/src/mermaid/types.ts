export type FlowDirection = "TD" | "TB" | "BT" | "LR" | "RL";

export type FlowNodeShape = "rect" | "rounded" | "stadium" | "diamond" | "circle" | "subroutine";

export type FlowNodeTone = "default" | "accent" | "primary" | "muted";

export type FlowEdgeStyle = "solid" | "dashed" | "thick" | "line";

export interface FlowNode {
  id: string;
  label: string;
  lines: string[];
  shape: FlowNodeShape;
  tone: FlowNodeTone;
}

export interface FlowEdge {
  from: string;
  to: string;
  label?: string;
  style: FlowEdgeStyle;
}

export interface FlowSubgraph {
  id: string;
  title: string;
  nodeIds: string[];
}

export interface FlowGraph {
  direction: FlowDirection;
  nodes: FlowNode[];
  edges: FlowEdge[];
  subgraphs: FlowSubgraph[];
}

export interface PositionedNode extends FlowNode {
  x: number;
  y: number;
  width: number;
  height: number;
  rank: number;
  order: number;
}

export interface PositionedSubgraph {
  id: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FlowLayout {
  width: number;
  height: number;
  direction: FlowDirection;
  nodes: PositionedNode[];
  edges: FlowEdge[];
  subgraphs: PositionedSubgraph[];
}
