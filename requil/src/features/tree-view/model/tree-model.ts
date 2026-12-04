import { linkFieldsOf } from '@core/data';
import type { Bundle } from '@core/model';
import { countPlans, createPlanResolver, evidenceLines, isBuiltNode } from '@core/concepts';
import { loadSwitchesConfig } from '@core/switches';
import type { TreeViewConfig } from '@core/views/tree-view.schema';
import { buildTreeNodes, type TreeNode, type TreeSource } from './build-tree-nodes';
import { readText, readValue } from './read-value';
import { createTreeGroups } from './tree-groups';
import { collectPlans } from './tree-plans';
import { createTreeStructure } from './tree-structure';
import { createTreeTexts } from './tree-texts';

export type TreeModelParams = {
  bundle: Bundle;
  config: TreeViewConfig;
  sources: TreeSource[];
  isOn: (item: unknown) => boolean;
  switchValues: Record<string, boolean>;
  hidden?: ReadonlySet<string>;
  isJoined?: boolean;
};

export type TreeModel = ReturnType<typeof createTreeModel>;

const STATE_FIELD = 'state';

export const createTreeModel = ({ bundle, config, sources, isOn, switchValues, hidden, isJoined }: TreeModelParams) => {
  const roots = buildTreeNodes(sources, { children: config.children, parent: config.parent });
  const texts = createTreeTexts({ bundle, config });
  const structure = createTreeStructure({ config, texts, roots, isOn, switchValues, hidden, isJoined });
  const groups = createTreeGroups({ bundle, config, texts, isOn, isRef: structure.isRef });
  const kinds = new Set(config.kinds.map((entry) => entry.kind));
  const hasKind = (kind: string) => kinds.has(kind);
  const conditionOf = (item: unknown) => readText(item, bundle.conditions.when);
  const linksOf = (node: TreeNode) => linkFieldsOf(bundle.kinds[node.kind], node.data);
  const scopeField = config.scope?.field ?? '';
  const isScopeStart = (node: TreeNode) => !!scopeField && readValue(node.data, scopeField) === true;
  const canMarkScope = (node: TreeNode) => !!scopeField && !!node.entity && bundle.kinds[node.kind]?.fields[scopeField]?.type === 'boolean';
  const hasSwitches = !!loadSwitchesConfig(bundle).config && !!bundle.conditions.when;
  const canPlanArea = (node: TreeNode) => hasSwitches && !!node.entity;
  const plans = collectPlans(roots, createPlanResolver(bundle));
  const planOf = (node: TreeNode) => plans.get(node.id) ?? null;
  const isBuilt = (node: TreeNode) => isBuiltNode(node.data);
  const evidenceOf = (node: TreeNode) => evidenceLines(node.data);
  const planCounts = countPlans(bundle.concepts, structure.everyNode.map((node) => ({ plan: planOf(node), isBuilt: isBuilt(node) })));
  const hasStates = structure.everyNode.some((node) => !!readText(node.data, STATE_FIELD));
  return { bundle, config, isOn, hasKind, conditionOf, linksOf, isScopeStart, canMarkScope, canPlanArea, planOf, isBuilt, evidenceOf, hasStates, planCounts, ...texts, ...structure, ...groups };
};
