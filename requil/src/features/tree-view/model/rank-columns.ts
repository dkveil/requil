export type RankEdge = { from: string; to: string };

export type RankResult = { ranks: Map<string, number>; backLinks: Set<number> };

const reaches = (adjacency: Map<string, string[]>, from: string, to: string) => {
  const seen = new Set<string>();
  const stack = [from];
  while (stack.length) {
    const current = stack.pop() ?? '';
    if (current === to) return true;
    if (seen.has(current)) continue;
    seen.add(current);
    stack.push(...(adjacency.get(current) ?? []));
  }
  return false;
};

const addEdge = (adjacency: Map<string, string[]>, { from, to }: RankEdge) => {
  const list = adjacency.get(from);
  if (list) list.push(to);
  else adjacency.set(from, [to]);
};

const longestPaths = (nodes: string[], adjacency: Map<string, string[]>) => {
  const incoming = new Map(nodes.map((id) => [id, 0]));
  for (const targets of adjacency.values()) for (const id of targets) incoming.set(id, (incoming.get(id) ?? 0) + 1);
  const ranks = new Map(nodes.map((id) => [id, 0]));
  const queue = nodes.filter((id) => !incoming.get(id));
  while (queue.length) {
    const id = queue.shift() ?? '';
    const rank = ranks.get(id) ?? 0;
    for (const target of adjacency.get(id) ?? []) {
      ranks.set(target, Math.max(ranks.get(target) ?? 0, rank + 1));
      const left = (incoming.get(target) ?? 0) - 1;
      incoming.set(target, left);
      if (!left) queue.push(target);
    }
  }
  return ranks;
};

export const assignRanks = (nodes: string[], treeEdges: RankEdge[], linkEdges: RankEdge[]): RankResult => {
  const adjacency = new Map<string, string[]>();
  treeEdges.forEach((edge) => addEdge(adjacency, edge));
  const backLinks = new Set<number>();
  linkEdges.forEach((edge, index) => {
    if (edge.from === edge.to || reaches(adjacency, edge.to, edge.from)) {
      backLinks.add(index);
      return;
    }
    addEdge(adjacency, edge);
  });
  return { ranks: longestPaths(nodes, adjacency), backLinks };
};
