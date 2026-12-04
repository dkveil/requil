import type { TreeIndexConfig } from '@core/views/tree-view.schema';
import type { TreeNode } from './build-tree-nodes';

export type IndexEntry = {
  key: string;
  id: string;
  anchor: string;
  label: string;
  paddingLeft: number;
  ancestors: string[];
  isSection: boolean;
};

type IndexEntriesParams = {
  roots: TreeNode[];
  visibleChildren: (node: TreeNode) => TreeNode[];
  indexOf: (node: TreeNode) => string;
  anchorOf: (node: TreeNode) => string;
  layout: TreeIndexConfig;
  isScopeStart?: (node: TreeNode) => boolean;
};

const NEVER = () => false;

export const buildIndexEntries = ({ roots, visibleChildren, indexOf, anchorOf, layout, isScopeStart = NEVER }: IndexEntriesParams): IndexEntry[] => {
  const entries: IndexEntry[] = [];
  const hasScopes = isScopeStart !== NEVER;
  const collect = (node: TreeNode, parentDepth: number, ancestors: string[]) => {
    const label = indexOf(node);
    const isStart = !ancestors.length || isScopeStart(node);
    const depth = hasScopes && isStart ? 0 : parentDepth;
    if (label) {
      const paddingLeft = layout.indent + Math.min(depth, layout.maxDepth) * layout.indentStep;
      entries.push({ key: `${entries.length}:${node.id}`, id: node.id, anchor: anchorOf(node), label, paddingLeft, ancestors, isSection: hasScopes && isStart });
    }
    for (const child of visibleChildren(node)) collect(child, label ? depth + 1 : depth, [...ancestors, node.id]);
  };
  for (const root of roots) collect(root, 0, []);
  return entries;
};
