import type { Bundle } from '@core/model';
import type { TreeViewConfig } from '@core/views/tree-view.schema';
import { buildTreeNodes, type TreeSource } from './build-tree-nodes';
import { readText } from './read-value';
import { createTreeGroups } from './tree-groups';
import { createTreeStructure } from './tree-structure';
import { createTreeTexts } from './tree-texts';

export type TreeModelParams = {
  bundle: Bundle;
  config: TreeViewConfig;
  sources: TreeSource[];
  isOn: (item: unknown) => boolean;
  switchValues: Record<string, boolean>;
  hidden?: ReadonlySet<string>;
};

export type TreeModel = ReturnType<typeof createTreeModel>;

export const createTreeModel = ({ bundle, config, sources, isOn, switchValues, hidden }: TreeModelParams) => {
  const roots = buildTreeNodes(sources, { children: config.children, parent: config.parent });
  const texts = createTreeTexts({ bundle, config });
  const structure = createTreeStructure({ config, texts, roots, isOn, switchValues, hidden });
  const groups = createTreeGroups({ bundle, config, texts, isOn, isRef: structure.isRef });
  const kinds = new Set(config.kinds.map((entry) => entry.kind));
  const hasKind = (kind: string) => kinds.has(kind);
  const conditionOf = (item: unknown) => readText(item, bundle.conditions.when);
  return { bundle, config, isOn, hasKind, conditionOf, ...texts, ...structure, ...groups };
};
