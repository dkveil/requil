import type { TreeIndexConfig } from '@core/views/tree-view.schema';
import type { TreeNode } from './build-tree-nodes';

export type IndexEntry = { key: string; id: string; anchor: string; label: string; paddingLeft: number; ancestors: string[] };

type IndexEntriesParams = {
  roots: TreeNode[];
  visibleChildren: (node: TreeNode) => TreeNode[];
  indexOf: (node: TreeNode) => string;
  anchorOf: (node: TreeNode) => string;
  layout: TreeIndexConfig;
};

export const buildIndexEntries = ({ roots, visibleChildren, indexOf, anchorOf, layout }: IndexEntriesParams): IndexEntry[] => {
  const entries: IndexEntry[] = [];
  const collect = (node: TreeNode, depth: number, ancestors: string[]) => {
    const label = indexOf(node);
    if (label) {
      const paddingLeft = layout.indent + Math.min(depth, layout.maxDepth) * layout.indentStep;
      entries.push({ key: `${entries.length}:${node.id}`, id: node.id, anchor: anchorOf(node), label, paddingLeft, ancestors });
    }
    for (const child of visibleChildren(node)) collect(child, label ? depth + 1 : depth, [...ancestors, node.id]);
  };
  for (const root of roots) collect(root, 0, []);
  return entries;
};
