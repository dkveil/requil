import { conceptFilePath } from '@core/bundle';
import { planAreaConcept, resolveAreaMember, type AreaConceptPlan } from '@core/concepts';
import type { Bundle, CreateAreaConceptInput, Finding, ProjectFiles } from '@core/model';
import { cleanStages } from './concept-stage-nodes';
import { conceptEditError, createConcept, updateConcept, type ConceptWriteResult } from './concept-files';
import { planEntityCreateIn, planEntityPatchIn, writePlannedEntity, type NewEntityResult, type PlannedEntity } from './entity-create';
import { hasKind } from './entity-files';
import { readKind } from './kind-file';
import { loadProject } from './load-project';
import { readProjectFiles } from './read-project-files';

type RefusalStatus = 400 | 404 | 409;

export type AreaConceptWriteResult =
  | { id: string; switchId: string; stageId: string | null; plan: AreaConceptPlan; written: string[]; error: null }
  | { id: null; status: RefusalStatus | 500; error: string; written: string[] };

export type AreaConceptStaging = { plan: AreaConceptPlan; entities: PlannedEntity[]; error: null } | { plan: null; status: RefusalStatus; error: string };

const findingText = (finding: Finding) => (finding.path ? `${finding.path}: ${finding.message}` : finding.message);

const refusalText = (refused: Extract<NewEntityResult, { id: null }>) => (refused.findings.length ? refused.findings.map(findingText).join('; ') : refused.error);

const refuse = (status: RefusalStatus, error: string): AreaConceptStaging => ({ plan: null, status, error });

const stageSwitch = (dir: string, files: ProjectFiles, bundle: Bundle, plan: AreaConceptPlan): NewEntityResult | null => {
  const { newSwitch } = plan;
  if (!newSwitch) return null;
  if (!hasKind(dir, newSwitch.kind)) return { id: null, status: 404, error: `unknown kind "${newSwitch.kind}"`, findings: [] };
  return planEntityCreateIn(dir, files, bundle, readKind(dir, newSwitch.kind), newSwitch);
};

const conceptError = (dir: string, plan: AreaConceptPlan): string | null => {
  const editError = plan.concept.isNew ? null : conceptEditError(dir, plan.concept.id);
  if (editError) return editError;
  return plan.stages ? cleanStages(plan.stages, plan.features).error : null;
};

export const stageAreaConcept = (dir: string, input: CreateAreaConceptInput): AreaConceptStaging => {
  const bundle = loadProject(dir);
  const files = readProjectFiles(dir);
  const planned = planAreaConcept(bundle, {
    name: input.name,
    entry: resolveAreaMember(bundle, input.entry),
    members: input.members.map((member) => resolveAreaMember(bundle, member)),
    fields: input.fields,
    target: { concept: input.concept, conceptName: input.conceptName, stage: input.stage, newStage: input.newStage },
  });
  if (planned.error != null) return refuse(400, planned.error);
  const { plan } = planned;
  const created = stageSwitch(dir, files, bundle, plan);
  if (created?.error != null) return refuse(created.status, `The new ${plan.newSwitch?.kind} is not valid: ${refusalText(created)}`);
  const withSwitch = created ? { ...files, ...created.files } : files;
  const patch = { set: { [plan.conditionField]: plan.areaSwitch.id } };
  const condition = plan.areaSwitch.isNew ? planEntityPatchIn(dir, withSwitch, bundle, plan.entry.kind, plan.entry.id, patch) : null;
  if (condition?.error != null) return refuse(condition.status, `The condition cannot be set on ${plan.entry.kind}/${plan.entry.id}: ${refusalText(condition)}`);
  const invalidConcept = conceptError(dir, plan);
  if (invalidConcept) return refuse(400, invalidConcept);
  return { plan, entities: [created, condition].flatMap((entity) => (entity ? [entity] : [])), error: null };
};

const partialFailure = (step: string, reason: string, written: string[]): AreaConceptWriteResult => ({
  id: null,
  status: 500,
  error: `${step} failed: ${reason}. Already written: ${written.length ? written.join(', ') : 'nothing'}.`,
  written,
});

const reasonOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const writeConcept = (dir: string, plan: AreaConceptPlan, written: string[]): ConceptWriteResult => {
  const stages = plan.stages ? { stages: plan.stages } : {};
  if (!plan.concept.isNew) return updateConcept(dir, loadProject(dir), plan.concept.id, { features: plan.features, ...stages });
  const created = createConcept(dir, loadProject(dir), { name: plan.concept.name, features: plan.features });
  if (created.error != null || !plan.stages) return created;
  written.push(conceptFilePath(created.id));
  return updateConcept(dir, loadProject(dir), created.id, stages);
};

export const createAreaConcept = (dir: string, input: CreateAreaConceptInput): AreaConceptWriteResult => {
  const staging = stageAreaConcept(dir, input);
  if (staging.error != null) return { id: null, status: staging.status, error: staging.error, written: [] };
  const { plan, entities } = staging;
  const written: string[] = [];
  for (const entity of entities) {
    try {
      writePlannedEntity(dir, entity);
    } catch (error) {
      return partialFailure(`Writing ${Object.keys(entity.files).join(', ')}`, reasonOf(error), written);
    }
    written.push(...Object.keys(entity.files));
  }
  const step = plan.concept.isNew ? 'Creating the concept' : `Updating concept "${plan.concept.id}"`;
  try {
    const concept = writeConcept(dir, plan, written);
    if (concept.error != null) return partialFailure(step, concept.error, written);
    const conceptFile = conceptFilePath(concept.id);
    return { id: concept.id, switchId: plan.areaSwitch.id, stageId: plan.stage?.id ?? null, plan, written: [...written.filter((file) => file !== conceptFile), conceptFile], error: null };
  } catch (error) {
    return partialFailure(step, reasonOf(error), written);
  }
};
