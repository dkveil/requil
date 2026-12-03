import { buildConceptBrief } from '@core/concepts';
import type { Bundle, ConceptDef } from '@core/model';
import { createSwitchEngine } from '@core/switches';
import { loadProject, readProjectFiles } from '@server/project-fs';
import { readUiState } from '@server/ui-state';

import type { ParsedArgs } from '../parse-args';

type FeatureSelection = { featureIds: string[]; error: null } | { featureIds: null; error: string };

const USAGE = 'Usage: concept <project dir> [concept id] [--features a,b,c | --selected]';
const NO_CONCEPTS_HINT = 'No concepts yet. Create one in the app or add concepts/<id>.yaml with id, name, status and features.';
const FEATURES_SEPARATOR = ',';
const COLUMN_SEPARATOR = '\t';

const selected = (featureIds: string[]): FeatureSelection => ({ featureIds, error: null });

const rejected = (error: string): FeatureSelection => ({ featureIds: null, error });

const listConcepts = (concepts: ConceptDef[]) => {
  if (!concepts.length) {
    console.log(NO_CONCEPTS_HINT);
    return 0;
  }
  for (const concept of concepts) console.log([concept.id, concept.status, concept.features.length, concept.name].join(COLUMN_SEPARATOR));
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

const unknownConcept = (concepts: ConceptDef[], id: string) => {
  const known = concepts.map((concept) => concept.id).join(', ');
  return `There is no concept "${id}".${known ? ` Known: ${known}.` : ''}`;
};

export const runConcept = (parsed: ParsedArgs) => {
  const [dir, conceptId] = parsed.positional;
  if (!dir) throw new Error(USAGE);
  const bundle = loadProject(dir);
  if (!conceptId) return listConcepts(bundle.concepts);
  const concept = bundle.concepts.find((candidate) => candidate.id === conceptId);
  if (!concept) {
    console.error(unknownConcept(bundle.concepts, conceptId));
    return 1;
  }
  const selection = selectFeatures(parsed, dir, bundle, concept);
  if (selection.error != null) {
    console.error(selection.error);
    return 1;
  }
  console.log(buildConceptBrief({ bundle, files: readProjectFiles(dir), concept, featureIds: selection.featureIds }).trimEnd());
  return 0;
};
