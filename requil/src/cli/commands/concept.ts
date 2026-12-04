import { buildConceptBrief, conceptStages, findStage, stageAddress } from '@core/concepts';
import type { Bundle, ConceptDef, ConceptStage } from '@core/model';
import { createSwitchEngine } from '@core/switches';
import { loadProject, readProjectFiles } from '@server/project-fs';
import { readUiState } from '@server/ui-state';

import { flagString, type ParsedArgs } from '../parse-args';
import { runConceptArea } from './concept-area';

type FeatureSelection = { featureIds: string[]; error: null } | { featureIds: null; error: string };

type StageSelection = { stage: ConceptStage | null; error: null } | { stage: null; error: string };

const USAGE = 'Usage: concept <project dir> [concept id] [--features a,b,c | --selected] [--stage <stage id>] [--stages]';
const NO_CONCEPTS_HINT = 'No concepts yet. Create one in the app or add concepts/<id>.yaml with id, name, status and features.';
const NO_STAGES_HINT = 'No stages yet. Plan them in the app or add a stages list to the concept file.';
const FEATURES_SEPARATOR = ',';
const AREA_ACTION = 'area';
const COLUMN_SEPARATOR = '\t';

const selected = (featureIds: string[]): FeatureSelection => ({ featureIds, error: null });

const rejected = (error: string): FeatureSelection => ({ featureIds: null, error });

const listConcepts = (concepts: ConceptDef[]) => {
  if (!concepts.length) {
    console.log(NO_CONCEPTS_HINT);
    return 0;
  }
  for (const concept of concepts) {
    console.log([concept.id, concept.status, concept.features.length, conceptStages(concept).length, concept.name].join(COLUMN_SEPARATOR));
  }
  return 0;
};

const listStages = (concept: ConceptDef) => {
  const stages = conceptStages(concept);
  if (!stages.length) {
    console.log(NO_STAGES_HINT);
    return 0;
  }
  for (const stage of stages) console.log([stageAddress(concept.id, stage.id), stage.features.length, stage.name].join(COLUMN_SEPARATOR));
  return 0;
};

const explicitFeatures = (concept: ConceptDef, flag: string | true): FeatureSelection => {
  if (flag === true) return rejected('--features needs a comma separated list of feature ids.');
  const ids = flag
    .split(FEATURES_SEPARATOR)
    .map((id) => id.trim())
    .filter(Boolean);
  const foreign = ids.filter((id) => !concept.features.includes(id));
  if (foreign.length) return rejected(`Not a feature of concept "${concept.id}": ${foreign.join(', ')}.`);
  return selected(ids);
};

const savedFeatures = (dir: string, bundle: Bundle, concept: ConceptDef): FeatureSelection => {
  const { switches, defaultsRev } = readUiState(dir);
  const state = createSwitchEngine(bundle).restore({ switches, defaultsRev });
  return selected(concept.features.filter((id) => state.values[id]));
};

const selectFeatures = (parsed: ParsedArgs, dir: string, bundle: Bundle, concept: ConceptDef): FeatureSelection => {
  const { features, selected: onlySelected } = parsed.flags;
  if (features != null && onlySelected) return rejected('Use either --features or --selected, not both.');
  if (features != null) return explicitFeatures(concept, features);
  if (onlySelected) return savedFeatures(dir, bundle, concept);
  return selected(concept.features);
};

const selectStage = (parsed: ParsedArgs, concept: ConceptDef): StageSelection => {
  if (parsed.flags.stage == null) return { stage: null, error: null };
  const stageId = flagString(parsed, 'stage');
  if (!stageId) return { stage: null, error: '--stage needs a stage id.' };
  const stage = findStage(concept, stageId);
  if (stage) return { stage, error: null };
  const known = conceptStages(concept)
    .map((candidate) => candidate.id)
    .join(', ');
  return { stage: null, error: `There is no stage "${stageId}" in concept "${concept.id}".${known ? ` Known: ${known}.` : ''}` };
};

const unknownConcept = (concepts: ConceptDef[], id: string) => {
  const known = concepts.map((concept) => concept.id).join(', ');
  return `There is no concept "${id}".${known ? ` Known: ${known}.` : ''}`;
};

const failWith = (error: string) => {
  console.error(error);
  return 1;
};

export const runConcept = (parsed: ParsedArgs) => {
  const [dir, conceptId] = parsed.positional;
  if (dir === AREA_ACTION) return runConceptArea(parsed);
  if (!dir) throw new Error(USAGE);
  const bundle = loadProject(dir);
  if (!conceptId) return listConcepts(bundle.concepts);
  const concept = bundle.concepts.find((candidate) => candidate.id === conceptId);
  if (!concept) return failWith(unknownConcept(bundle.concepts, conceptId));
  if (parsed.flags.stages) return listStages(concept);
  const stage = selectStage(parsed, concept);
  if (stage.error != null) return failWith(stage.error);
  const selection = selectFeatures(parsed, dir, bundle, concept);
  if (selection.error != null) return failWith(selection.error);
  console.log(buildConceptBrief({ bundle, files: readProjectFiles(dir), concept, stage: stage.stage, featureIds: selection.featureIds }).trimEnd());
  return 0;
};
