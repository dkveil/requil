import type { AreaNodeInput } from '@core/model';

export type AreaPlanRequest = { label: string; entry: AreaNodeInput; members: AreaNodeInput[]; nested: string[] };

export const NEW_CONCEPT = '';

export const NO_STAGE = '';

export const NEW_STAGE = '(new stage)';

export type AreaTargetDraft = { concept: string; conceptName: string; stage: string; stageName: string };

export const INITIAL_TARGET: AreaTargetDraft = { concept: NEW_CONCEPT, conceptName: '', stage: NO_STAGE, stageName: '' };

export type AreaTargetInput = { concept?: string; conceptName?: string; stage?: string; newStage?: string };

export const targetInput = (draft: AreaTargetDraft, name: string): AreaTargetInput => ({
  ...(draft.concept === NEW_CONCEPT ? { conceptName: draft.conceptName.trim() || name } : { concept: draft.concept }),
  ...(draft.stage === NEW_STAGE ? { newStage: draft.stageName } : draft.stage === NO_STAGE ? {} : { stage: draft.stage }),
});
