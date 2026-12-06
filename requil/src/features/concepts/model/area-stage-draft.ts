import type { AreaTarget, TemporaryValue } from '@core/concepts';
import type { ConceptDef, ConceptStage } from '@core/model';
import type { AreaPlanRequest } from './area-plan-request';

export const NEW_CONCEPT = '(new concept)';

export const NO_STAGE = '(no stage)';

export const NEW_STAGE = '(new stage)';

export type AreaStageDraft = { concept: string; conceptName: string; stage: string; stageName: string; temporary: boolean; until: string };

const DEFAULT_STAGE_WORD = 'Stage';
const NUMBERED_NAME = /^(.*?)(\d+)\s*$/;

export const nextStageName = (stages: ConceptStage[]) => {
  const names = new Set(stages.map((stage) => stage.name));
  const last = stages.at(-1)?.name ?? '';
  const match = NUMBERED_NAME.exec(last);
  const prefix = match?.[1] ?? `${DEFAULT_STAGE_WORD} `;
  let number = match ? Number(match[2]) + 1 : stages.length + 1;
  while (names.has(`${prefix}${number}`)) number += 1;
  return `${prefix}${number}`;
};

const stagesOf = (concepts: ConceptDef[], conceptId: string) => concepts.find((concept) => concept.id === conceptId)?.stages ?? [];

export const defaultStage = (concepts: ConceptDef[], conceptId: string, preferred: string | null) => {
  const stages = stagesOf(concepts, conceptId);
  if (preferred && stages.some((stage) => stage.id === preferred)) return preferred;
  return stages[0]?.id ?? NO_STAGE;
};

const initialConcept = (concepts: ConceptDef[], current: AreaPlanRequest['current']) => {
  const [first, ...others] = concepts;
  if (!first) return NEW_CONCEPT;
  if (!others.length) return first.id;
  return current && concepts.some((concept) => concept.id === current.conceptId) ? current.conceptId : first.id;
};

export const initialStageDraft = (concepts: ConceptDef[], request: AreaPlanRequest): AreaStageDraft => {
  const { current } = request;
  const concept = initialConcept(concepts, current);
  const preferred = current?.conceptId === concept ? current.stageId : null;
  const isOwnUnstaged = !!request.ownPlannedBy && current?.isStart && current.conceptId === concept && !current.stageId;
  const stage = isOwnUnstaged ? NO_STAGE : defaultStage(concepts, concept, preferred);
  const [untilConcept, untilStage = ''] = typeof request.ownTemporary === 'string' ? request.ownTemporary.split('/') : [];
  return { concept, conceptName: '', stage, stageName: nextStageName(stagesOf(concepts, concept)), temporary: request.ownTemporary != null, until: untilConcept === concept ? untilStage : '' };
};

export const conceptChanged = (concepts: ConceptDef[], draft: AreaStageDraft, concept: string): AreaStageDraft => ({
  ...draft,
  concept,
  stage: defaultStage(concepts, concept, null),
  stageName: nextStageName(stagesOf(concepts, concept)),
});

export const draftTarget = (draft: AreaStageDraft, fallbackName: string): AreaTarget => ({
  ...(draft.concept === NEW_CONCEPT ? { conceptName: draft.conceptName.trim() || fallbackName } : { concept: draft.concept }),
  ...(draft.stage === NEW_STAGE ? { newStage: draft.stageName } : draft.stage === NO_STAGE ? {} : { stage: draft.stage }),
});

export const untilOptions = (concepts: ConceptDef[], draft: AreaStageDraft): ConceptStage[] => {
  if (draft.stage === NEW_STAGE) return [];
  const stages = stagesOf(concepts, draft.concept);
  const own = stages.findIndex((stage) => stage.id === draft.stage);
  return stages.slice(own + 1);
};

export const draftTemporary = (concepts: ConceptDef[], draft: AreaStageDraft, own: TemporaryValue | null): TemporaryValue | null | undefined => {
  if (!draft.temporary) return own == null ? undefined : null;
  const isOffered = untilOptions(concepts, draft).some((stage) => stage.id === draft.until);
  return isOffered ? `${draft.concept}/${draft.until}` : true;
};
