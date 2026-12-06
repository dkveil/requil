import { conceptFilePath } from '@core/bundle';
import type { AreaTargetConcept } from '@core/concepts';
import type { ConceptStage } from '@core/model';
import { conceptEditError, createConcept, updateConcept, type ConceptWriteResult } from './concept-files';
import { cleanStages } from './concept-stage-nodes';
import { loadProject } from './load-project';

export type AreaTargetWrite = { concept: AreaTargetConcept; features: string[] | null; stages: ConceptStage[] | null };

export const areaTargetError = (dir: string, target: AreaTargetWrite, conceptFeatures: string[]): string | null => {
  const editError = target.concept.isNew ? null : conceptEditError(dir, target.concept.id);
  if (editError) return editError;
  return target.stages ? cleanStages(target.stages, target.features ?? conceptFeatures).error : null;
};

export const writeAreaTarget = (dir: string, target: AreaTargetWrite, written: string[]): ConceptWriteResult => {
  const stages = target.stages ? { stages: target.stages } : {};
  const features = target.features ? { features: target.features } : {};
  if (!target.concept.isNew) return updateConcept(dir, loadProject(dir), target.concept.id, { ...features, ...stages });
  const created = createConcept(dir, loadProject(dir), { name: target.concept.name, features: target.features ?? [] });
  if (created.error != null || !target.stages) return created;
  written.push(conceptFilePath(created.id));
  return updateConcept(dir, loadProject(dir), created.id, stages);
};

export const reasonOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const partialFailureText = (step: string, reason: string, written: string[]) =>
  `${step} failed: ${reason}. Already written: ${written.length ? written.join(', ') : 'nothing'}.`;
