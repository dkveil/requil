import fs from 'node:fs';
import path from 'node:path';
import { Document, isMap, isScalar, parseDocument } from 'yaml';
import { conceptFilePath, CONCEPTS_DIR, isEntityId } from '@core/bundle';
import type { Bundle, ConceptPatch, ConceptStatus, CreateConceptInput } from '@core/model';
import { loadSwitchesConfig } from '@core/switches';
import { uniqueSlug } from '@shared/lib/slugify';
import { cleanStages, FEATURES_KEY, filterConceptFeatures, filterStageFeatures, seqStrings, STAGES_KEY, stagesNode } from './concept-stage-nodes';

export type ConceptWriteResult = { id: string; error: null } | { id: null; error: string; status: number };

type ConceptFile = { id: string; fileId: string; file: string; document: Document.Parsed };

const CONCEPT_FILE_PATTERN = /\.ya?ml$/;
const CONCEPT_KEY_ORDER: string[] = ['id', 'name', 'status', 'color', 'group', 'summary', 'order', FEATURES_KEY, STAGES_KEY];
const OPTIONAL_TEXT_KEYS = ['color', 'group', 'summary'] as const;
const INITIAL_STATUS: ConceptStatus = 'draft';
const UNFOLDED_LINE_WIDTH = 0;

const success = (id: string): ConceptWriteResult => ({ id, error: null });

const failure = (status: number, error: string): ConceptWriteResult => ({ id: null, error, status });

const missingConcept = (id: string) => failure(404, `There is no concept "${id}".`);

const conceptsDirOf = (dir: string) => path.join(dir, CONCEPTS_DIR);

const readConceptFile = (conceptsDir: string, name: string): ConceptFile => {
  const file = path.join(conceptsDir, name);
  const document = parseDocument(fs.readFileSync(file, 'utf8'));
  const fileId = name.replace(CONCEPT_FILE_PATTERN, '');
  const ownId = document.get('id');
  return { id: typeof ownId === 'string' && ownId ? ownId : fileId, fileId, file, document };
};

const readConceptFiles = (dir: string): ConceptFile[] => {
  const conceptsDir = conceptsDirOf(dir);
  if (!fs.existsSync(conceptsDir)) return [];
  return fs
    .readdirSync(conceptsDir)
    .filter((name) => CONCEPT_FILE_PATTERN.test(name))
    .sort()
    .map((name) => readConceptFile(conceptsDir, name));
};

const findConcept = (concepts: ConceptFile[], id: string) => (isEntityId(id) ? (concepts.find((concept) => concept.id === id) ?? null) : null);

const isEditable = ({ document }: ConceptFile) => !document.errors.length && isMap(document.contents);

const writeDocument = (file: string, document: Document) => fs.writeFileSync(file, document.toString({ lineWidth: UNFOLDED_LINE_WIDTH }));

const uniqueIds = (ids: string[]) => [...new Set(ids)];

const featuresError = (bundle: Bundle, features: string[]): string | null => {
  const switchKind = loadSwitchesConfig(bundle).config?.kind;
  if (!switchKind) return 'The project has no valid switches.yaml, so a concept has no features to hold.';
  const known = new Set((bundle.entities[switchKind] ?? []).map((entity) => entity.id));
  const unknown = features.filter((feature) => !known.has(feature));
  return unknown.length ? `Not a ${switchKind} of this project: ${unknown.join(', ')}.` : null;
};

const releaseFeatures = (others: ConceptFile[], features: string[]) => {
  if (!features.length) return;
  const moved = new Set(features);
  for (const other of others) {
    if (isEditable(other) && filterConceptFeatures(other.document, (feature) => !moved.has(feature))) writeDocument(other.file, other.document);
  }
};

const setKey = (document: Document, key: string, value: unknown) => {
  const { contents } = document;
  if (!isMap(contents) || contents.has(key)) {
    document.set(key, value);
    return;
  }
  const laterKeys = CONCEPT_KEY_ORDER.slice(CONCEPT_KEY_ORDER.indexOf(key) + 1);
  const index = contents.items.findIndex((pair) => isScalar(pair.key) && laterKeys.includes(String(pair.key.value)));
  const pair = document.createPair(key, value);
  if (index < 0) contents.items.push(pair);
  else contents.items.splice(index, 0, pair);
};

const setOptionalText = (document: Document, key: string, value: string) => {
  const text = value.trim();
  if (text) setKey(document, key, text);
  else document.delete(key);
};

export const createConcept = (dir: string, bundle: Bundle, input: CreateConceptInput): ConceptWriteResult => {
  const name = input.name.trim();
  if (!name) return failure(400, 'The concept needs a name.');
  const features = uniqueIds(input.features);
  const invalid = featuresError(bundle, features);
  if (invalid) return failure(400, invalid);
  const existing = readConceptFiles(dir);
  const id = uniqueSlug(name, new Set(existing.flatMap((concept) => [concept.id, concept.fileId])));
  const document = new Document({ id, name, status: INITIAL_STATUS, [FEATURES_KEY]: features });
  for (const key of OPTIONAL_TEXT_KEYS) setOptionalText(document, key, input[key] ?? '');
  fs.mkdirSync(conceptsDirOf(dir), { recursive: true });
  writeDocument(path.join(dir, conceptFilePath(id)), document);
  releaseFeatures(existing, features);
  return success(id);
};

export const updateConcept = (dir: string, bundle: Bundle, id: string, patch: ConceptPatch): ConceptWriteResult => {
  const concepts = readConceptFiles(dir);
  const concept = findConcept(concepts, id);
  if (!concept) return missingConcept(id);
  if (!isEditable(concept)) return failure(400, `The file of concept "${id}" is not a valid YAML map; fix it by hand first.`);
  const name = patch.name?.trim();
  if (patch.name != null && !name) return failure(400, 'The concept needs a name.');
  const features = patch.features ? uniqueIds(patch.features) : null;
  const invalid = features ? featuresError(bundle, features) : null;
  if (invalid) return failure(400, invalid);
  const { document } = concept;
  const stages = patch.stages ? cleanStages(patch.stages, features ?? seqStrings(document.get(FEATURES_KEY, true))) : null;
  if (stages?.error != null) return failure(400, stages.error);
  if (name) setKey(document, 'name', name);
  if (patch.status) setKey(document, 'status', patch.status);
  for (const key of OPTIONAL_TEXT_KEYS) {
    const value = patch[key];
    if (value != null) setOptionalText(document, key, value);
  }
  if (features) {
    const kept = new Set(features);
    setKey(document, FEATURES_KEY, document.createNode(features));
    filterStageFeatures(document, (feature) => kept.has(feature));
  }
  if (stages?.stages.length) setKey(document, STAGES_KEY, stagesNode(document, stages.stages));
  else if (stages) document.delete(STAGES_KEY);
  writeDocument(concept.file, document);
  if (features) releaseFeatures(concepts.filter((other) => other !== concept), features);
  return success(id);
};

export const deleteConcept = (dir: string, id: string): ConceptWriteResult => {
  const concept = findConcept(readConceptFiles(dir), id);
  if (!concept) return missingConcept(id);
  fs.rmSync(concept.file);
  return success(id);
};

export const conceptEditError = (dir: string, id: string): string | null => {
  const concept = findConcept(readConceptFiles(dir), id);
  if (!concept) return `There is no concept "${id}".`;
  return isEditable(concept) ? null : `The file of concept "${id}" is not a valid YAML map; fix it by hand first.`;
};
