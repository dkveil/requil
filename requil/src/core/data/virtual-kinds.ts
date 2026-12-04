import type { Bundle, Entity } from '@core/model';

import { isRecord } from './record';

export const FEATURE_TARGET = '@feature';
export const CONCEPT_TARGET = '@concept';
export const STAGE_TARGET = '@stage';
export const VIRTUAL_KINDS = [FEATURE_TARGET, CONCEPT_TARGET, STAGE_TARGET] as const;
export const VIRTUAL_KIND_LABELS: Record<string, { name: string; plural: string }> = {
  [FEATURE_TARGET]: { name: 'Feature', plural: 'Features' },
  [CONCEPT_TARGET]: { name: 'Concept', plural: 'Concepts' },
  [STAGE_TARGET]: { name: 'Stage', plural: 'Stages' },
};

const CONCEPTS_DIR = 'concepts';
const STAGE_SEPARATOR = '/';

export const isVirtualKind = (kind: string | null | undefined): boolean => VIRTUAL_KINDS.some((item) => item === kind);

const configKind = (bundle: Bundle, path: string[]): string | null => {
  let current: unknown = bundle.switchesConfig;
  for (const key of path) current = isRecord(current) ? current[key] : null;
  return typeof current === 'string' && bundle.kinds[current] ? current : null;
};

export const switchKindOfBundle = (bundle: Bundle): string | null => configKind(bundle, ['kind']);

export const featureKindsOf = (bundle: Bundle): string[] => {
  const switchKind = switchKindOfBundle(bundle);
  if (!switchKind) return [];
  const choiceKind = configKind(bundle, ['choices', 'kind']);
  return choiceKind && choiceKind !== switchKind ? [switchKind, choiceKind] : [switchKind];
};

export const expandRefKinds = (bundle: Bundle, kinds: string[]): string[] => [
  ...new Set(kinds.flatMap((kind) => (kind === FEATURE_TARGET ? featureKindsOf(bundle) : [kind]))),
];

export const conceptFile = (conceptId: string) => `${CONCEPTS_DIR}/${conceptId}.yaml`;

export const stageTargetId = (conceptId: string, stageId: string) => `${conceptId}${STAGE_SEPARATOR}${stageId}`;

export const splitStageTargetId = (id: string): { conceptId: string; stageId: string } | null => {
  const separator = id.indexOf(STAGE_SEPARATOR);
  return separator > 0 ? { conceptId: id.slice(0, separator), stageId: id.slice(separator + 1) } : null;
};

const conceptEntities = (bundle: Bundle): Entity[] =>
  bundle.concepts.map((concept) => ({ id: concept.id, kind: CONCEPT_TARGET, data: { ...concept }, file: conceptFile(concept.id) }));

const stageEntities = (bundle: Bundle): Entity[] =>
  bundle.concepts.flatMap((concept) =>
    (concept.stages ?? []).map((stage) => ({
      id: stageTargetId(concept.id, stage.id),
      kind: STAGE_TARGET,
      data: { ...stage, concept: concept.id },
      file: conceptFile(concept.id),
    })),
  );

export const virtualEntities = (bundle: Bundle, kind: string): Entity[] => {
  if (kind === CONCEPT_TARGET) return conceptEntities(bundle);
  if (kind === STAGE_TARGET) return stageEntities(bundle);
  return [];
};

export const entitiesOfKind = (bundle: Bundle, kind: string): Entity[] => {
  if (kind === FEATURE_TARGET) return featureKindsOf(bundle).flatMap((item) => bundle.entities[item] ?? []);
  if (isVirtualKind(kind)) return virtualEntities(bundle, kind);
  return bundle.entities[kind] ?? [];
};

export const isKnownTargetKind = (bundle: Bundle, kind: string) => !!bundle.kinds[kind] || isVirtualKind(kind);
