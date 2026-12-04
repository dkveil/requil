import { CONCEPT_TARGET, splitStageTargetId, STAGE_TARGET } from '@core/data';
import { useProjectStore } from '@entities/project';

export type OpenTarget = (kind: string, id: string) => void;

export const isConceptKind = (kind: string) => kind === CONCEPT_TARGET || kind === STAGE_TARGET;

export const revealConceptTarget = (kind: string, id: string) => {
  const { revealConcept } = useProjectStore.getState();
  if (kind === CONCEPT_TARGET) {
    revealConcept(id, null);
    return;
  }
  const stage = splitStageTargetId(id);
  if (stage) revealConcept(stage.conceptId, stage.stageId);
};
