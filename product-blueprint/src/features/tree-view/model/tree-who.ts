import type { TreeNode } from './build-tree-nodes';
import type { TreeModel } from './tree-model';

export const WHO_SEPARATOR = ' · ';

export const whoParts = (model: TreeModel, node: TreeNode): string[] => [
  ...(model.config.variant ? [model.variantLabel(model.variantOf(node))] : []),
  ...(model.hasCaption(node) ? [model.caption(node)] : []),
];
