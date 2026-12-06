import { collectArea, ownTemporary, PLANNED_BY_KEY } from '@core/concepts';
import type { AreaNodeInput } from '@core/model';
import type { AreaPlanRequest } from '@features/concepts';
import type { TreeNode } from './build-tree-nodes';
import { readText } from './read-value';
import type { TreeModel } from './tree-model';

const childrenOf = (node: TreeNode) => node.children;

const labelOf = (model: TreeModel, node: TreeNode) => model.indexLabel(node) || model.title(node) || node.id;

const planLabel = (model: TreeModel, node: TreeNode) => model.planOf(node)?.label ?? '';

const nodeById = (model: TreeModel, id: string) => model.everyNode.find((node) => node.id === id) ?? null;

export const entryArea = (model: TreeModel, entry: TreeNode): AreaPlanRequest => {
  const switchArea = collectArea({ entry, childrenOf, isBoundary: model.config.scope ? model.isScopeStart : undefined });
  const planArea = collectArea({ entry, childrenOf, isBoundary: (node) => !!model.planOf(node)?.isStart });
  const toInput = (node: TreeNode): AreaNodeInput => ({ kind: node.kind, id: node.entity?.id ?? node.id, when: model.conditionOf(node.data) });
  const ancestors = model.ancestorsOf(entry.id).flatMap((id) => nodeById(model, id) ?? []);
  const source = ancestors.find((node) => model.planOf(node)?.isStart);
  return {
    label: labelOf(model, entry),
    entry: toInput(entry),
    members: switchArea.members.map(toInput),
    nested: switchArea.nested.map((node) => labelOf(model, node)),
    steps: planArea.members.length,
    keepsOwn: planArea.nested.map((node) => ({ label: labelOf(model, node), plan: planLabel(model, node) })),
    current: model.planOf(entry),
    inheritedFrom: source ? labelOf(model, source) : '',
    ownPlannedBy: readText(entry.data, PLANNED_BY_KEY),
    ownTemporary: ownTemporary(entry.data),
    canSwitch: model.hasSwitches,
  };
};
