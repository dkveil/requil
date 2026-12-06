import { conceptFilePath } from '@core/bundle';
import { planAreaStage, PLANNED_BY_KEY, TEMPORARY_KEY, type AreaStagePlan } from '@core/concepts';
import type { EntityPatch, PlanAreaInput } from '@core/model';
import { areaTargetError, partialFailureText, reasonOf, writeAreaTarget } from './area-target-write';
import { planEntityPatchIn, writePlannedEntity, type NewEntityResult, type PlannedEntity } from './entity-create';
import { loadProject } from './load-project';
import { readProjectFiles } from './read-project-files';

type RefusalStatus = 400 | 404 | 409;

export type AreaStageStaging = { plan: AreaStagePlan; entity: PlannedEntity | null; error: null } | { plan: null; status: RefusalStatus; error: string };

export type AreaStageWriteResult =
  | { plan: AreaStagePlan; conceptId: string | null; stageId: string | null; written: string[]; error: null }
  | { plan: null; status: RefusalStatus | 500; error: string; written: string[] };

const refuse = (status: RefusalStatus, error: string): AreaStageStaging => ({ plan: null, status, error });

const refusalText = (refused: Extract<NewEntityResult, { id: null }>) => (refused.findings.length ? refused.findings.map((finding) => finding.message).join('; ') : refused.error);

const patchOf = (plan: AreaStagePlan): EntityPatch | null => {
  const set: Record<string, unknown> = {};
  const unset: string[] = [];
  if (plan.plannedBy !== (plan.previous || null)) {
    if (plan.plannedBy) set[PLANNED_BY_KEY] = plan.plannedBy;
    else unset.push(PLANNED_BY_KEY);
  }
  if (plan.temporary !== plan.previousTemporary) {
    if (plan.temporary != null) set[TEMPORARY_KEY] = plan.temporary;
    else unset.push(TEMPORARY_KEY);
  }
  if (!Object.keys(set).length && !unset.length) return null;
  return { ...(Object.keys(set).length ? { set } : {}), ...(unset.length ? { unset } : {}) };
};

const writesConcept = (plan: AreaStagePlan) => !!plan.concept && (plan.concept.isNew || !!plan.stages);

export const stageAreaStage = (dir: string, input: PlanAreaInput): AreaStageStaging => {
  const bundle = loadProject(dir);
  const planned = planAreaStage(bundle, {
    entry: input.entry,
    name: input.name,
    remove: input.remove,
    target: { concept: input.concept, conceptName: input.conceptName, stage: input.stage, newStage: input.newStage },
    temporary: input.temporary,
  });
  if (planned.error != null) return refuse(400, planned.error);
  const { plan } = planned;
  const conceptFeatures = bundle.concepts.find((concept) => concept.id === plan.concept?.id)?.features ?? [];
  const invalidConcept = plan.concept && writesConcept(plan) ? areaTargetError(dir, { concept: plan.concept, features: null, stages: plan.stages }, conceptFeatures) : null;
  if (invalidConcept) return refuse(400, invalidConcept);
  const patch = patchOf(plan);
  if (!patch) return { plan, entity: null, error: null };
  const entity = planEntityPatchIn(dir, readProjectFiles(dir), bundle, plan.entry.kind, plan.entry.id, patch);
  if (entity.error != null) return refuse(entity.status, `The plan cannot be set on ${plan.entry.kind}/${plan.entry.id}: ${refusalText(entity)}`);
  return { plan, entity, error: null };
};

const failure = (step: string, reason: string, written: string[]): AreaStageWriteResult => ({ plan: null, status: 500, error: partialFailureText(step, reason, written), written });

const writeConceptPart = (dir: string, plan: AreaStagePlan, written: string[]): string | null => {
  if (!plan.concept || !writesConcept(plan)) return null;
  const step = plan.concept.isNew ? 'Creating the concept' : `Updating concept "${plan.concept.id}"`;
  try {
    const result = writeAreaTarget(dir, { concept: plan.concept, features: null, stages: plan.stages }, written);
    if (result.error != null) return partialFailureText(step, result.error, written);
    const file = conceptFilePath(result.id);
    if (!written.includes(file)) written.push(file);
    return null;
  } catch (error) {
    return partialFailureText(step, reasonOf(error), written);
  }
};

export const writeAreaStage = (dir: string, input: PlanAreaInput): AreaStageWriteResult => {
  const staging = stageAreaStage(dir, input);
  if (staging.error != null) return { plan: null, status: staging.status, error: staging.error, written: [] };
  const { plan, entity } = staging;
  const written: string[] = [];
  const conceptFailure = writeConceptPart(dir, plan, written);
  if (conceptFailure) return { plan: null, status: 500, error: conceptFailure, written };
  if (entity) {
    try {
      writePlannedEntity(dir, entity);
    } catch (error) {
      return failure(`Writing ${Object.keys(entity.files).join(', ')}`, reasonOf(error), written);
    }
    written.push(...Object.keys(entity.files));
  }
  return { plan, conceptId: plan.concept?.id ?? null, stageId: plan.stage?.id ?? null, written, error: null };
};
