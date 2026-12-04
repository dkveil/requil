import type { TreeNode } from './build-tree-nodes';
import { assignRanks } from './rank-columns';

export type JoinedLink = { via: TreeNode; from: TreeNode; to: TreeNode; isBack: boolean };

export type JoinedGraph = {
  links: JoinedLink[];
  joined: ReadonlySet<string>;
  columnOf: (node: TreeNode) => number;
  linksFrom: (id: string) => JoinedLink[];
  linksTo: (id: string) => JoinedLink[];
  sourceOf: (transitionId: string) => TreeNode | null;
};

type JoinParams = {
  roots: TreeNode[];
  childrenOf: (node: TreeNode) => TreeNode[];
  isRef: (node: TreeNode) => boolean;
  targetAnchorOf: (node: TreeNode) => string;
  anchorOf: (node: TreeNode) => string;
};

type Visit = { node: TreeNode; parent: TreeNode | null };

const walk = (roots: TreeNode[], childrenOf: (node: TreeNode) => TreeNode[]) => {
  const visits: Visit[] = [];
  const seen = new Set<string>();
  const collect = (node: TreeNode, parent: TreeNode | null) => {
    if (seen.has(node.id)) return;
    seen.add(node.id);
    visits.push({ node, parent });
    for (const child of childrenOf(node)) collect(child, node);
  };
  for (const root of roots) collect(root, null);
  return visits;
};

export const joinPaths = ({ roots, childrenOf, isRef, targetAnchorOf, anchorOf }: JoinParams): JoinedGraph => {
  const visits = walk(roots, childrenOf);
  const byAnchor = new Map<string, TreeNode>();
  for (const { node } of visits) {
    const anchor = anchorOf(node);
    if (anchor && !isRef(node) && !byAnchor.has(anchor)) byAnchor.set(anchor, node);
  }
  const pending: Omit<JoinedLink, 'isBack'>[] = [];
  for (const { node, parent } of visits) {
    if (!parent || !isRef(node) || childrenOf(node).length) continue;
    const target = byAnchor.get(targetAnchorOf(node));
    if (target) pending.push({ via: node, from: parent, to: target });
  }
  const joined = new Set(pending.map((link) => link.via.id));
  const kept = visits.filter(({ node }) => !joined.has(node.id));
  const treeEdges = kept.flatMap(({ node, parent }) => (parent ? [{ from: parent.id, to: node.id }] : []));
  const { ranks, backLinks } = assignRanks(
    kept.map(({ node }) => node.id),
    treeEdges,
    pending.map((link) => ({ from: link.from.id, to: link.to.id })),
  );
  const links = pending.map((link, index) => ({ ...link, isBack: backLinks.has(index) }));
  return {
    links,
    joined,
    columnOf: (node) => ranks.get(node.id) ?? 0,
    linksFrom: (id) => links.filter((link) => link.from.id === id),
    linksTo: (id) => links.filter((link) => link.to.id === id),
    sourceOf: (transitionId) => links.find((link) => link.via.id === transitionId)?.from ?? null,
  };
};
