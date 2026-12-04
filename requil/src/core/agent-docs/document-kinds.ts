import { CONCEPT_TARGET, FEATURE_TARGET, STAGE_TARGET } from '@core/data';
import { compareText, type IndexEntity, type ProjectIndex } from '@core/index';
import type { Bundle, FieldDef, KindDef } from '@core/model';

const LINK_TARGETS = [FEATURE_TARGET, CONCEPT_TARGET, STAGE_TARGET];
const TARGET_RELATIONS = new Set(['ref', 'link', 'child']);
const MAX_TARGETS = 8;
const STATUS_FIELD = 'status';
const NO_VALUE = '-';

const pointsAtTarget = (def: FieldDef): boolean => {
  if (def.type === 'list') return pointsAtTarget(def.of);
  if (def.type !== 'ref') return false;
  return [...(def.kind ? [def.kind] : []), ...(def.kinds ?? [])].some((kind) => LINK_TARGETS.includes(kind));
};

export const isDocumentKind = (kind: KindDef) => Boolean(kind.body) || Object.values(kind.fields).some(pointsAtTarget);

export const documentKinds = (bundle: Bundle): KindDef[] =>
  Object.values(bundle.kinds)
    .filter(isDocumentKind)
    .sort((left, right) => compareText(left.id, right.id));

export const statusFieldOf = (kind: KindDef): string | null => {
  const status = kind.fields[STATUS_FIELD];
  if (status?.type === 'enum') return STATUS_FIELD;
  return Object.entries(kind.fields).find(([, def]) => def.type === 'enum')?.[0] ?? null;
};

export const documentStatus = (bundle: Bundle, entity: IndexEntity): string => {
  const kind = bundle.kinds[entity.kind];
  const field = kind ? statusFieldOf(kind) : null;
  const data = field ? bundle.entities[entity.kind]?.find((candidate) => candidate.id === entity.id)?.data : null;
  const value = field && data ? data[field] : null;
  return typeof value === 'string' && value ? value : entity.state || NO_VALUE;
};

export const documentTargets = (index: ProjectIndex, address: string): string => {
  const targets = [
    ...new Set(
      (index.outgoing.get(address) ?? [])
        .filter((edge) => TARGET_RELATIONS.has(edge.rel) && edge.to !== address)
        .map((edge) => edge.to.split('#')[0] ?? edge.to),
    ),
  ];
  const shown = targets.slice(0, MAX_TARGETS);
  const rest = targets.length - shown.length;
  return [...shown, ...(rest > 0 ? [`+${rest}`] : [])].join(' ') || NO_VALUE;
};

export const documentEntities = (bundle: Bundle, index: ProjectIndex) => {
  const kinds = new Set(documentKinds(bundle).map((kind) => kind.id));
  return index.entities.filter((entity) => !entity.owner && kinds.has(entity.kind));
};
