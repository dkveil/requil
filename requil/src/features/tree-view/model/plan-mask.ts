import type { ConceptStageChoice, NodePlan, TemporaryMark } from '@core/concepts';
import type { ConceptDef } from '@core/model';
import type { TreeNode } from './build-tree-nodes';

export type PlanChoice = { conceptsOff: readonly string[]; conceptStages: ConceptStageChoice };

const chosenIndexes = (concepts: ConceptDef[], conceptStages: ConceptStageChoice) =>
  new Map(
    concepts.flatMap((concept) => {
      const stageId = conceptStages[concept.id];
      const index = stageId ? (concept.stages ?? []).findIndex((stage) => stage.id === stageId) : -1;
      return index >= 0 ? [[concept.id, index] as const] : [];
    }),
  );

export const createPlanMask = (concepts: ConceptDef[], choice: PlanChoice, planOf: (node: TreeNode) => NodePlan | null) => {
  const hidden = new Set(choice.conceptsOff);
  const chosen = chosenIndexes(concepts, choice.conceptStages);
  if (!hidden.size && !chosen.size) return null;
  return (node: TreeNode) => {
    const plan = planOf(node);
    if (!plan || plan.source !== 'plannedBy') return true;
    if (hidden.has(plan.conceptId)) return false;
    const limit = chosen.get(plan.conceptId);
    return limit == null || (plan.stageIndex >= 0 && plan.stageIndex <= limit);
  };
};

export const createTemporaryMask = (concepts: ConceptDef[], choice: PlanChoice, temporaryOf: (node: TreeNode) => TemporaryMark | null) => {
  const chosen = chosenIndexes(concepts, choice.conceptStages);
  if (!chosen.size) return null;
  return (node: TreeNode) => {
    const end = temporaryOf(node)?.end;
    const limit = end ? chosen.get(end.conceptId) : null;
    return limit == null || !end || end.stageIndex > limit;
  };
};
