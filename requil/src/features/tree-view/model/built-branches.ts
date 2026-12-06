import type { TreeNode } from './build-tree-nodes';

export const collectBuiltBranches = (roots: TreeNode[], isBuilt: (node: TreeNode) => boolean): ReadonlySet<string> => {
  const kept = new Set<string>();
  const visited = new Set<string>();
  const visit = (node: TreeNode): boolean => {
    if (visited.has(node.id)) return kept.has(node.id);
    visited.add(node.id);
    const hasBuiltBelow = node.children.map(visit).some(Boolean);
    if (isBuilt(node) || hasBuiltBelow) kept.add(node.id);
    return kept.has(node.id);
  };
  for (const root of roots) visit(root);
  return kept;
};
