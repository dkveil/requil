import { isMap, isScalar, isSeq, Pair, Scalar, YAMLSeq, type Document, type YAMLMap } from 'yaml';
import { ENTITY_ID_RULE, isEntityId } from '@core/bundle';
import type { ConceptStage } from '@core/model';

export type CleanStagesResult = { stages: ConceptStage[]; error: null } | { stages: null; error: string };

type KeepFeature = (feature: string) => boolean;

export const FEATURES_KEY = 'features';
export const STAGES_KEY = 'stages';

const scalarText = (item: unknown) => String(isScalar(item) ? item.value : item);

export const seqStrings = (node: unknown): string[] => (isSeq(node) ? node.items.map(scalarText) : []);

const filterSeq = (node: unknown, keep: KeepFeature) => {
  if (!isSeq(node)) return false;
  const kept = node.items.filter((item) => keep(scalarText(item)));
  if (kept.length === node.items.length) return false;
  node.items = kept;
  return true;
};

const stageMaps = (document: Document) => {
  const stages = document.get(STAGES_KEY, true);
  return isSeq(stages) ? stages.items.filter(isMap) : [];
};

export const filterStageFeatures = (document: Document, keep: KeepFeature) =>
  stageMaps(document)
    .map((stage) => filterSeq(stage.get(FEATURES_KEY, true), keep))
    .some(Boolean);

export const filterConceptFeatures = (document: Document, keep: KeepFeature) => {
  const inFeatures = filterSeq(document.get(FEATURES_KEY, true), keep);
  const inStages = filterStageFeatures(document, keep);
  return inFeatures || inStages;
};

const stageError = (stages: ConceptStage[], conceptFeatures: string[]): string | null => {
  const inConcept = new Set(conceptFeatures);
  const ids = new Set<string>();
  const planned = new Set<string>();
  for (const stage of stages) {
    if (!isEntityId(stage.id)) return `Stage id "${stage.id}" is not valid (${ENTITY_ID_RULE}).`;
    if (ids.has(stage.id)) return `Stage id "${stage.id}" is used twice.`;
    ids.add(stage.id);
    if (!stage.name) return `Stage "${stage.id}" needs a name.`;
    const foreign = stage.features.filter((feature) => !inConcept.has(feature));
    if (foreign.length) return `Not a feature of this concept: ${foreign.join(', ')}.`;
    const repeated = stage.features.find((feature) => planned.has(feature));
    if (repeated) return `"${repeated}" is in more than one stage.`;
    for (const feature of stage.features) planned.add(feature);
  }
  return null;
};

export const cleanStages = (input: ConceptStage[], conceptFeatures: string[]): CleanStagesResult => {
  const stages = input.map((stage) => {
    const summary = stage.summary?.trim();
    const notes = stage.notes?.trim();
    return { id: stage.id.trim(), name: stage.name.trim(), features: [...new Set(stage.features)], ...(summary ? { summary } : {}), ...(notes ? { notes } : {}) };
  });
  const error = stageError(stages, conceptFeatures);
  return error ? { stages: null, error } : { stages, error: null };
};

const sameList = (left: string[], right: string[]) => left.length === right.length && left.every((value, index) => value === right[index]);

const STAGE_TEXT_KEYS = ['summary', 'notes'] as const;
const LINE_BREAK = '\n';

const textScalar = (value: string) => {
  const scalar = new Scalar(value);
  if (value.includes(LINE_BREAK)) scalar.type = Scalar.BLOCK_LITERAL;
  return scalar;
};

const setStageText = (node: YAMLMap, key: string, value: string | undefined) => {
  if (!value) {
    node.delete(key);
    return;
  }
  const scalar = textScalar(value);
  if (node.has(key)) {
    node.set(key, scalar);
    return;
  }
  const index = node.items.findIndex((pair) => isScalar(pair.key) && pair.key.value === FEATURES_KEY);
  const pair = new Pair(new Scalar(key), scalar);
  if (index < 0) node.items.push(pair);
  else node.items.splice(index, 0, pair);
};

const updateStageNode = (document: Document, node: YAMLMap, stage: ConceptStage) => {
  node.set('name', stage.name);
  for (const key of STAGE_TEXT_KEYS) setStageText(node, key, stage[key]);
  if (!sameList(seqStrings(node.get(FEATURES_KEY, true)), stage.features)) node.set(FEATURES_KEY, document.createNode(stage.features));
  return node;
};

export const stagesNode = (document: Document, stages: ConceptStage[]): YAMLSeq => {
  const existing = new Map(stageMaps(document).map((node) => [String(node.get('id')), node]));
  const items = stages.map((stage) => {
    const node = existing.get(stage.id);
    return node ? updateStageNode(document, node, stage) : document.createNode(stage);
  });
  const current = document.get(STAGES_KEY, true);
  const sequence = isSeq(current) ? current : new YAMLSeq();
  sequence.items = items;
  return sequence;
};
