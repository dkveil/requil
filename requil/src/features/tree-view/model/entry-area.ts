import { collectArea } from '@core/concepts';
import type { AreaNodeInput } from '@core/model';
import type { AreaPlanRequest } from '@features/concepts';
import type { TreeNode } from './build-tree-nodes';
import type { TreeModel } from './tree-model';

const childrenOf = (node: TreeNode) => node.children;

const labelOf = (model: TreeModel, node: TreeNode) => model.indexLabel(node) || model.title(node) || node.id;

export const entryArea = (model: TreeModel, entry: TreeNode): AreaPlanRequest => {
  const { members, nested } = collectArea({ entry, childrenOf, isBoundary: model.config.scope ? model.isScopeStart : undefined });
  const toInput = (node: TreeNode): AreaNodeInput => ({ kind: node.kind, id: node.entity?.id ?? node.id, when: model.conditionOf(node.data) });
  return { label: labelOf(model, entry), entry: toInput(entry), members: members.map(toInput), nested: nested.map((node) => labelOf(model, node)) };
};
