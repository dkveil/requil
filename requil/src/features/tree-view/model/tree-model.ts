import { linkFieldsOf } from '@core/data';
import type { Bundle } from '@core/model';
import { countPlans, createPlanResolver, createTemporaryResolver, evidenceLines, isBuiltNode, ownTemporary } from '@core/concepts';
import { loadSwitchesConfig } from '@core/switches';
import type { TreeViewConfig } from '@core/views/tree-view.schema';
import { buildTreeNodes, type TreeNode, type TreeSource } from './build-tree-nodes';
import { readText, readValue } from './read-value';
import { createTreeGroups } from './tree-groups';
import { collectBuiltBranches } from './built-branches';
import { createPlanMask, createTemporaryMask, type PlanChoice } from './plan-mask';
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
  onlyBuilt?: boolean;
  currentOnly?: boolean;
  planChoice?: PlanChoice;
};

export type TreeModel = ReturnType<typeof createTreeModel>;

const STATE_FIELD = 'state';
const NO_CHOICE: PlanChoice = { conceptsOff: [], conceptStages: {} };

type KeepRule = ((node: TreeNode) => boolean) | null;

const keepAll = (rules: KeepRule[]) => {
  const active = rules.filter((rule): rule is (node: TreeNode) => boolean => !!rule);
  return active.length ? (node: TreeNode) => active.every((rule) => rule(node)) : undefined;
};

export const createTreeModel = ({ bundle, config, sources, isOn, switchValues, hidden, isJoined, onlyBuilt = false, currentOnly = false, planChoice = NO_CHOICE }: TreeModelParams) => {
  const roots = buildTreeNodes(sources, { children: config.children, parent: config.parent });
  const texts = createTreeTexts({ bundle, config });
  const isBuilt = (node: TreeNode) => isBuiltNode(node.data);
  const builtBranches = collectBuiltBranches(roots, isBuilt);
  const hasBuilt = builtBranches.size > 0;
  const isCurrentOnly = currentOnly && hasBuilt;
  const showsOnlyBuilt = (onlyBuilt || isCurrentOnly) && hasBuilt;
  const choice = isCurrentOnly ? NO_CHOICE : planChoice;
  const plans = collectPlans(roots, createPlanResolver(bundle));
  const planOf = (node: TreeNode) => plans.get(node.id) ?? null;
  const temporaries = collectPlans(roots, createTemporaryResolver(bundle));
  const temporaryOf = (node: TreeNode) => temporaries.get(node.id) ?? null;
  const ownTemporaryOf = (node: TreeNode) => ownTemporary(node.data);
  const isPlanKept = keepAll([createPlanMask(bundle.concepts, choice, planOf), createTemporaryMask(bundle.concepts, choice, temporaryOf)]);
  const isKept = keepAll([showsOnlyBuilt ? (node) => builtBranches.has(node.id) : null, isPlanKept ?? null]);
  const isPresent = isCurrentOnly ? (node: TreeNode) => builtBranches.has(node.id) || isOn(node.data) : undefined;
  const structure = createTreeStructure({ config, texts, roots, isOn, switchValues, hidden, isJoined, isKept, isPlanKept, isPresent });
  const groups = createTreeGroups({ bundle, config, texts, isOn, isRef: structure.isRef });
  const kinds = new Set(config.kinds.map((entry) => entry.kind));
  const hasKind = (kind: string) => kinds.has(kind);
  const conditionOf = (item: unknown) => readText(item, bundle.conditions.when);
  const linksOf = (node: TreeNode) => linkFieldsOf(bundle.kinds[node.kind], node.data);
  const scopeField = config.scope?.field ?? '';
  const isScopeStart = (node: TreeNode) => !!scopeField && readValue(node.data, scopeField) === true;
  const canMarkScope = (node: TreeNode) => !!scopeField && !!node.entity && bundle.kinds[node.kind]?.fields[scopeField]?.type === 'boolean';
  const hasSwitches = !!loadSwitchesConfig(bundle).config && !!bundle.conditions.when;
  const canPlanArea = (node: TreeNode) => !!node.entity && (hasSwitches || bundle.concepts.length > 0);
  const evidenceOf = (node: TreeNode) => evidenceLines(node.data);
  const planCounts = countPlans(bundle.concepts, structure.everyNode.map((node) => ({ plan: planOf(node), isBuilt: isBuilt(node) })));
  const hasStates = structure.everyNode.some((node) => !!readText(node.data, STATE_FIELD));
  const showsBuiltControls = hasStates || bundle.concepts.length > 0;
  return {
    bundle,
    config,
    isOn,
    hasKind,
    conditionOf,
    linksOf,
    isScopeStart,
    canMarkScope,
    canPlanArea,
    hasSwitches,
    planOf,
    temporaryOf,
    ownTemporaryOf,
    isBuilt,
    hasBuilt,
    showsOnlyBuilt,
    isCurrentOnly,
    evidenceOf,
    hasStates,
    showsBuiltControls,
    planCounts,
    ...texts,
    ...structure,
    ...groups,
  };
};
