import { conceptStages } from '@core/concepts';
import type { ConceptDef, ConceptStage } from '@core/model';
import { uniqueSlug } from '@shared/lib/slugify';

export type DraftStage = { key: string; id: string | null; name: string; summary?: string; notes?: string };

export type StageAssignment = Record<string, string>;

export type StagePlanDraft = { stages: DraftStage[]; assignment: StageAssignment; nextKey: number };

const NEW_KEY_PREFIX = 'new:';
const NEW_STAGE_NAME = 'Stage';

export const initialDraft = (concept: ConceptDef): StagePlanDraft => {
  const stages = conceptStages(concept);
  const assignment: StageAssignment = {};
  for (const stage of stages) for (const feature of stage.features) assignment[feature] ??= stage.id;
  return { stages: stages.map((stage) => ({ key: stage.id, id: stage.id, name: stage.name, summary: stage.summary, notes: stage.notes })), assignment, nextKey: 1 };
};

export const addStage = (draft: StagePlanDraft): StagePlanDraft => ({
  ...draft,
  stages: [...draft.stages, { key: `${NEW_KEY_PREFIX}${draft.nextKey}`, id: null, name: `${NEW_STAGE_NAME} ${draft.stages.length + 1}` }],
  nextKey: draft.nextKey + 1,
});

export const renameStage = (draft: StagePlanDraft, key: string, name: string): StagePlanDraft => ({
  ...draft,
  stages: draft.stages.map((stage) => (stage.key === key ? { ...stage, name } : stage)),
});

export const moveStage = (draft: StagePlanDraft, key: string, offset: number): StagePlanDraft => {
  const from = draft.stages.findIndex((stage) => stage.key === key);
  const to = from + offset;
  const moving = draft.stages[from];
  if (!moving || to < 0 || to >= draft.stages.length) return draft;
  const stages = draft.stages.filter((stage) => stage.key !== key);
  stages.splice(to, 0, moving);
  return { ...draft, stages };
};

export const removeStage = (draft: StagePlanDraft, key: string): StagePlanDraft => ({
  ...draft,
  stages: draft.stages.filter((stage) => stage.key !== key),
  assignment: Object.fromEntries(Object.entries(draft.assignment).filter(([, stageKey]) => stageKey !== key)),
});

export const assignFeature = (draft: StagePlanDraft, feature: string, key: string): StagePlanDraft => {
  const assignment = Object.fromEntries(Object.entries(draft.assignment).filter(([id]) => id !== feature));
  return { ...draft, assignment: key ? { ...assignment, [feature]: key } : assignment };
};

export const resolveStages = (draft: StagePlanDraft, features: string[]): ConceptStage[] => {
  const taken = new Set(draft.stages.flatMap((stage) => (stage.id ? [stage.id] : [])));
  return draft.stages.map((stage) => {
    const id = stage.id ?? uniqueSlug(stage.name, taken);
    taken.add(id);
    const summary = stage.summary?.trim();
    const notes = stage.notes?.trim();
    return {
      id,
      name: stage.name.trim(),
      features: features.filter((feature) => draft.assignment[feature] === stage.key),
      ...(summary ? { summary } : {}),
      ...(notes ? { notes } : {}),
    };
  });
};
