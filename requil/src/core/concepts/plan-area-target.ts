import type { ConceptDef, ConceptStage } from '@core/model';
import { uniqueSlug } from '@shared/lib/slugify';
import { conceptStages } from './concept-stages';

export type AreaTarget = { concept?: string; conceptName?: string; stage?: string; newStage?: string };

export type AreaTargetConcept = { id: string; name: string; isNew: boolean };

export type AreaTargetStage = { id: string; name: string; isNew: boolean };

export type AreaRestage = { id: string; fromStage: string };

export type PlannedTarget = {
  concept: AreaTargetConcept;
  features: string[];
  added: string[];
  stage: AreaTargetStage | null;
  stages: ConceptStage[] | null;
  restaged: AreaRestage[];
};

export type PlannedTargetResult = { target: PlannedTarget; error: null } | { target: null; error: string };

type PlanTargetParams = { concepts: ConceptDef[]; name: string; target: AreaTarget; areaFeatures: string[] };

const refuse = (error: string): PlannedTargetResult => ({ target: null, error });

const trimmed = (value: string | undefined) => value?.trim() ?? '';

const resolveConcept = (concepts: ConceptDef[], name: string, target: AreaTarget): { concept: AreaTargetConcept; existing: ConceptDef | null } | string => {
  const conceptId = trimmed(target.concept);
  const conceptName = trimmed(target.conceptName);
  if (conceptId && conceptName) return 'Choose an existing concept or a name for a new one, not both.';
  if (conceptId) {
    const existing = concepts.find((concept) => concept.id === conceptId);
    if (!existing) return `There is no concept "${conceptId}".`;
    return { concept: { id: existing.id, name: existing.name, isNew: false }, existing };
  }
  const newName = conceptName || name;
  return { concept: { id: uniqueSlug(newName, new Set(concepts.map((concept) => concept.id))), name: newName, isNew: true }, existing: null };
};

const resolveStage = (existing: ConceptDef | null, target: AreaTarget): AreaTargetStage | null | string => {
  const stageId = trimmed(target.stage);
  const hasNewStage = target.newStage != null;
  if (stageId && hasNewStage) return 'Choose an existing stage or a name for a new one, not both.';
  if (hasNewStage) {
    const stageName = trimmed(target.newStage);
    if (!stageName) return 'The new stage needs a name.';
    const taken = new Set(existing ? conceptStages(existing).map((stage) => stage.id) : []);
    return { id: uniqueSlug(stageName, taken), name: stageName, isNew: true };
  }
  if (!stageId) return null;
  const found = existing ? conceptStages(existing).find((stage) => stage.id === stageId) : null;
  if (!found) return `There is no stage "${stageId}" in ${existing ? `concept "${existing.id}"` : 'a new concept'}.`;
  return { id: found.id, name: found.name, isNew: false };
};

const plannedStages = (current: ConceptStage[], stage: AreaTargetStage, areaFeatures: string[]): ConceptStage[] => {
  const moving = new Set(areaFeatures);
  const kept = current.map((item) => ({ ...item, features: item.features.filter((feature) => !moving.has(feature)) }));
  const withArea = (item: ConceptStage) => ({ ...item, features: [...new Set([...item.features, ...areaFeatures])] });
  if (stage.isNew) return [...kept, withArea({ id: stage.id, name: stage.name, features: [] })];
  return kept.map((item) => (item.id === stage.id ? withArea(item) : item));
};

const restagedOf = (current: ConceptStage[], stage: AreaTargetStage, areaFeatures: string[]): AreaRestage[] =>
  areaFeatures.flatMap((feature) => {
    const from = current.find((item) => item.id !== stage.id && item.features.includes(feature));
    return from ? [{ id: feature, fromStage: from.name }] : [];
  });

export const planAreaTarget = ({ concepts, name, target, areaFeatures }: PlanTargetParams): PlannedTargetResult => {
  const resolved = resolveConcept(concepts, name, target);
  if (typeof resolved === 'string') return refuse(resolved);
  const { concept, existing } = resolved;
  const stage = resolveStage(existing, target);
  if (typeof stage === 'string') return refuse(stage);
  const current = existing?.features ?? [];
  const added = areaFeatures.filter((feature) => !current.includes(feature));
  const currentStages = existing ? conceptStages(existing) : [];
  return {
    error: null,
    target: {
      concept,
      features: [...current, ...added],
      added,
      stage,
      stages: stage ? plannedStages(currentStages, stage, areaFeatures) : null,
      restaged: stage ? restagedOf(currentStages, stage, areaFeatures) : [],
    },
  };
};
