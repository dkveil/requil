import type { NodePlan, PlanResolver } from '@core/concepts';
import type { TreeNode } from './build-tree-nodes';

export const collectPlans = (roots: TreeNode[], resolve: PlanResolver): ReadonlyMap<string, NodePlan> => {
  const plans = new Map<string, NodePlan>();
  const visit = (node: TreeNode, ancestors: unknown[]) => {
    if (plans.has(node.id)) return;
    const chain = [node.data, ...ancestors];
    const plan = resolve(chain);
    if (plan) plans.set(node.id, plan);
    for (const child of node.children) visit(child, chain);
  };
  for (const root of roots) visit(root, []);
  return plans;
};
