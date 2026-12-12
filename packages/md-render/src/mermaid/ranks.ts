import type { FlowGraph } from "./types";

/**
 * Iterative DFS postorder over `neighbours`, visiting `roots` in order and
 * following neighbours in list order. When `allowed` is given, only those
 * vertices are traversed. Iterative so deep charts cannot overflow the stack.
 */
function dfsPostorder<T>(
  roots: readonly T[],
  neighbours: ReadonlyMap<T, readonly T[]>,
  allowed?: ReadonlySet<T>,
): T[] {
  const visited = new Set<T>();
  const postorder: T[] = [];

  for (const root of roots) {
    if (visited.has(root) || (allowed && !allowed.has(root))) continue;
    const stack: Array<{ id: T; nextIndex: number }> = [{ id: root, nextIndex: 0 }];
    visited.add(root);
    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      const children = neighbours.get(frame.id) ?? [];
      if (frame.nextIndex < children.length) {
        const child = children[frame.nextIndex];
        frame.nextIndex += 1;
        if (visited.has(child) || (allowed && !allowed.has(child))) continue;
        visited.add(child);
        stack.push({ id: child, nextIndex: 0 });
      } else {
        postorder.push(frame.id);
        stack.pop();
      }
    }
  }

  return postorder;
}

function pushUnique(map: Map<string, string[]>, key: string, value: string): void {
  const list = map.get(key) ?? [];
  if (!list.includes(value)) list.push(value);
  map.set(key, list);
}

/**
 * Assigns a layer (rank) to every node.
 *
 * Plain longest-path relaxation diverges on cycles: each pass around a cycle
 * raises every rank on it again, so N passes produce O(N^2) ranks and a chart
 * thousands of pixels tall. Instead, strongly connected components (SCCs) are
 * condensed into a DAG on which longest-path is well defined, and nodes inside
 * an SCC are layered by longest path over only the edges that move forward in
 * a DFS reverse-postorder of the component (back edges are still drawn, they
 * simply do not push ranks forward). For an acyclic graph every SCC is a
 * singleton, so the result is exactly the classic longest-path layering.
 *
 * The maximum rank never exceeds `nodes.length - 1`: along any path the ranks
 * gained inside a component are bounded by its size minus one, and the
 * component ranks themselves add at most one step per component.
 */
export function assignRanks(graph: FlowGraph): Map<string, number> {
  const nodeIds = graph.nodes.map((node) => node.id);
  const nodeIndex = new Map(nodeIds.map((id, index) => [id, index]));
  const known = new Set(nodeIds);

  const outgoing = new Map<string, string[]>();
  const incoming = new Map<string, string[]>();
  for (const edge of graph.edges) {
    // Self-loops and dangling endpoints never affect layering.
    if (edge.from === edge.to || !known.has(edge.from) || !known.has(edge.to)) continue;
    pushUnique(outgoing, edge.from, edge.to);
    pushUnique(incoming, edge.to, edge.from);
  }

  // Kosaraju's algorithm: order by DFS finish times on the graph, then peel
  // off components on the reversed graph in reverse finish order.
  const finishOrder = dfsPostorder(nodeIds, outgoing);
  const components: string[][] = [];
  const componentOf = new Map<string, number>();
  const assigned = new Set<string>();
  for (let i = finishOrder.length - 1; i >= 0; i -= 1) {
    const start = finishOrder[i];
    if (assigned.has(start)) continue;
    const componentIndex = components.length;
    const members: string[] = [];
    const stack = [start];
    assigned.add(start);
    while (stack.length > 0) {
      const id = stack.pop()!;
      members.push(id);
      componentOf.set(id, componentIndex);
      for (const predecessor of incoming.get(id) ?? []) {
        if (assigned.has(predecessor)) continue;
        assigned.add(predecessor);
        stack.push(predecessor);
      }
    }
    components.push(members);
  }

  // Layer nodes inside each component. Only edges that go forward in the
  // component's DFS reverse-postorder contribute, which keeps the internal
  // longest path finite while preserving the natural flow order (e.g. a
  // chain that loops back to its first node still layers 0, 1, 2, ...).
  const internalRank = new Map<string, number>(nodeIds.map((id) => [id, 0]));
  const span = components.map(() => 0);
  components.forEach((members, componentIndex) => {
    if (members.length < 2) return;
    const allowed = new Set(members);
    const roots = [...members].sort((a, b) => (nodeIndex.get(a) ?? 0) - (nodeIndex.get(b) ?? 0));
    const ordering = dfsPostorder(roots, outgoing, allowed).reverse();
    const position = new Map(ordering.map((id, index) => [id, index]));
    for (const id of ordering) {
      const rank = internalRank.get(id) ?? 0;
      for (const to of outgoing.get(id) ?? []) {
        if (componentOf.get(to) !== componentIndex) continue;
        if ((position.get(to) ?? 0) <= (position.get(id) ?? 0)) continue;
        internalRank.set(to, Math.max(internalRank.get(to) ?? 0, rank + 1));
      }
    }
    span[componentIndex] = Math.max(...members.map((id) => internalRank.get(id) ?? 0), 0);
  });

  // Longest path on the condensed DAG, weighted by each component's span so
  // that a component sits strictly after every component that precedes it.
  const componentOutgoing = new Map<number, number[]>();
  for (const edge of graph.edges) {
    if (!known.has(edge.from) || !known.has(edge.to)) continue;
    const from = componentOf.get(edge.from) ?? 0;
    const to = componentOf.get(edge.to) ?? 0;
    if (from === to) continue;
    const list = componentOutgoing.get(from) ?? [];
    if (!list.includes(to)) list.push(to);
    componentOutgoing.set(from, list);
  }
  const componentOrder = dfsPostorder(
    components.map((_, index) => index),
    componentOutgoing,
  ).reverse();

  const componentRank = components.map(() => 0);
  for (const from of componentOrder) {
    for (const to of componentOutgoing.get(from) ?? []) {
      componentRank[to] = Math.max(componentRank[to], componentRank[from] + span[from] + 1);
    }
  }

  return new Map(
    nodeIds.map((id) => [
      id,
      (componentRank[componentOf.get(id) ?? 0] ?? 0) + (internalRank.get(id) ?? 0),
    ]),
  );
}
