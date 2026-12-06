import type { TreeNode } from './build-tree-nodes';

export const collectPlans = <T>(roots: TreeNode[], resolve: (chain: unknown[]) => T | null): ReadonlyMap<string, T> => {
  const found = new Map<string, T>();
  const visited = new Set<string>();
  const visit = (node: TreeNode, ancestors: unknown[]) => {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    const chain = [node.data, ...ancestors];
    const value = resolve(chain);
    if (value) found.set(node.id, value);
    for (const child of node.children) visit(child, chain);
  };
  for (const root of roots) visit(root, []);
  return found;
};
