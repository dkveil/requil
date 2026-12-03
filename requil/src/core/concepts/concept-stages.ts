import { conceptFilePath, ENTITY_ID_RULE, isEntityId } from '@core/bundle/bundle-paths';
import type { ConceptDef, ConceptStage, Finding } from '@core/model';

export type RequiresOf = (feature: string) => string[];

const STAGE_ADDRESS_SEPARATOR = '/';

export const stageAddress = (conceptId: string, stageId: string) => `${conceptId}${STAGE_ADDRESS_SEPARATOR}${stageId}`;

export const conceptStages = (concept: ConceptDef): ConceptStage[] => concept.stages ?? [];

export const findStage = (concept: ConceptDef, stageId: string): ConceptStage | null =>
  conceptStages(concept).find((stage) => stage.id === stageId) ?? null;

export const stageIndexByFeature = (concept: ConceptDef): Map<string, number> => {
  const index = new Map<string, number>();
  conceptStages(concept).forEach((stage, position) => {
    for (const feature of stage.features) if (!index.has(feature)) index.set(feature, position);
  });
  return index;
};

export const unplannedFeatures = (concept: ConceptDef): string[] => {
  const planned = stageIndexByFeature(concept);
  return concept.features.filter((feature) => !planned.has(feature));
};

export const featuresThroughStage = (concept: ConceptDef, stageId: string): Set<string> | null => {
  const stages = conceptStages(concept);
  const last = stages.findIndex((stage) => stage.id === stageId);
  if (last < 0) return null;
  return new Set(stages.slice(0, last + 1).flatMap((stage) => stage.features));
};

type StageCheck = { concept: ConceptDef; file: string; findings: Finding[] };

const report = (check: StageCheck, level: Finding['level'], code: string, message: string) =>
  check.findings.push({ level, code, message, file: check.file });

const stageLabel = (concept: ConceptDef, stage: ConceptStage) => `“${stage.name}” (${stageAddress(concept.id, stage.id)})`;

const placeFeatures = (check: StageCheck): Map<string, number> => {
  const { concept } = check;
  const inConcept = new Set(concept.features);
  const seenIds = new Set<string>();
  const stageOf = new Map<string, number>();
  conceptStages(concept).forEach((stage, position) => {
    const label = stageLabel(concept, stage);
    if (!isEntityId(stage.id)) report(check, 'error', 'concept-stage-id-invalid', `Stage id “${stage.id}” in concept “${concept.id}” is not valid (${ENTITY_ID_RULE}).`);
    if (seenIds.has(stage.id)) report(check, 'error', 'concept-stage-duplicate', `Concept “${concept.id}” has more than one stage with the id “${stage.id}”.`);
    seenIds.add(stage.id);
    for (const feature of stage.features) {
      if (!inConcept.has(feature)) {
        report(check, 'error', 'concept-stage-feature-foreign', `Stage ${label} lists “${feature}”, which is not a feature of concept “${concept.id}”.`);
        continue;
      }
      if (stageOf.has(feature)) {
        report(check, 'error', 'concept-stage-feature-twice', `“${feature}” is in more than one stage of concept “${concept.id}”; ${label} repeats it.`);
        continue;
      }
      stageOf.set(feature, position);
    }
  });
  return stageOf;
};

export const checkConceptStages = (concept: ConceptDef, requiresOf: RequiresOf): Finding[] => {
  const stages = conceptStages(concept);
  if (!stages.length) return [];
  const check: StageCheck = { concept, file: conceptFilePath(concept.id), findings: [] };
  const stageOf = placeFeatures(check);
  const inConcept = new Set(concept.features);
  for (const [feature, position] of stageOf) {
    const stage = stages[position];
    if (!stage) continue;
    for (const required of requiresOf(feature)) {
      if (required === feature || !inConcept.has(required)) continue;
      const requiredPosition = stageOf.get(required);
      const requiredStage = requiredPosition == null ? null : stages[requiredPosition];
      if (!requiredStage) {
        report(check, 'warning', 'concept-stage-unplanned-dependency', `“${feature}” in stage ${stageLabel(concept, stage)} requires “${required}”, which is in no stage.`);
        continue;
      }
      if ((requiredPosition ?? 0) <= position) continue;
      report(check, 'error', 'concept-stage-order', `“${feature}” in stage ${stageLabel(concept, stage)} requires “${required}”, which comes later in stage ${stageLabel(concept, requiredStage)}.`);
    }
  }
  return check.findings;
};
