import type { TreeNode } from './build-tree-nodes';

type Placement = 'root' | 'kept' | 'removed';

type LiftRootsParams = {
  roots: TreeNode[];
  isNodeOn: (node: TreeNode) => boolean;
  isKept: (node: TreeNode) => boolean;
  isPlanKept?: (node: TreeNode) => boolean;
};

const NOTHING_LIFTED: ReadonlySet<string> = new Set();

export const liftRoots = ({ roots, isNodeOn, isKept, isPlanKept }: LiftRootsParams) => {
  const isIncluded = (node: TreeNode) => isNodeOn(node) && isKept(node);
  if (!isPlanKept) return { shownRoots: roots.filter(isIncluded), lifted: NOTHING_LIFTED };
  const shownRoots: TreeNode[] = [];
  const lifted = new Set<string>();
  const seen = new Set<string>();
  const visit = (node: TreeNode, placement: Placement) => {
    if (seen.has(node.id) || !isNodeOn(node)) return;
    seen.add(node.id);
    const isShown = isKept(node);
    if (isShown && placement !== 'kept') shownRoots.push(node);
    if (isShown && placement === 'removed') lifted.add(node.id);
    if (!isShown && isPlanKept(node)) return;
    for (const child of node.children) visit(child, isShown ? 'kept' : 'removed');
  };
  for (const root of roots) visit(root, 'root');
  return { shownRoots, lifted };
};
