import { requestEntityDelete } from '@features/entity-lifecycle';
import type { TreeDialogs } from '../hooks/use-tree-dialogs';
import type { TreeNode } from '../model/build-tree-nodes';
import { canAddSteps, placeAfter, placeBelow } from '../model/step-places';
import type { TreeModel } from '../model/tree-model';

export type StepActions = {
  addBelow: (() => void) | null;
  addAfter: (() => void) | null;
  addTransition: (() => void) | null;
  deleteStep: (() => void) | null;
};

const TRAILING_ELLIPSIS = /…$/;

export const stepActionsOf = (model: TreeModel, dialogs: TreeDialogs, node: TreeNode): StepActions | null => {
  const entity = node.entity;
  if (!entity || !canAddSteps(model, node)) return null;
  const { labels, anchors } = model.config;
  const label = `“${model.indexLabel(node) || model.title(node) || node.id}”`;
  const below = placeBelow(model, node);
  const after = placeAfter(model, node);
  const canLink = !!anchors?.goto && !!anchors.field && !!below;
  return {
    addBelow: below ? () => dialogs.openStep(below, `${labels.addBelow} ${label}`) : null,
    addAfter: after ? () => dialogs.openStep(after, `${labels.addAfter} ${label}`) : null,
    addTransition: canLink && below ? () => dialogs.openTransition(below, `${labels.addTransition.replace(TRAILING_ELLIPSIS, '')}`) : null,
    deleteStep: () => requestEntityDelete({ kind: node.kind, id: entity.id }),
  };
};
