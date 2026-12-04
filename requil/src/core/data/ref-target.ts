import type { Bundle, Entity, FieldDef } from '@core/model';

import { ALIAS_SEPARATOR } from './entities';
import { refKinds } from './field-defs';
import { readPath } from './path';
import { entitiesOfKind } from './virtual-kinds';

export type RefDef = Extract<FieldDef, { type: 'ref' }>;

export type RefCandidate = { head: string; element: string | null };

export type RefTarget = { entity: Entity; element: string | null };

export type ItemPath = { list: string; key: string | null };

const ELEMENT_KEY_PATTERN = /^[\p{L}\p{N}_-]+/u;

export const isRefDef = (def: FieldDef | undefined): def is RefDef => def?.type === 'ref';

export const isSiblingItemRef = (def: RefDef): boolean => !!def.item && !def.separator;

export const isAllowedRefValue = (def: RefDef, value: string): boolean => !!def.also?.includes(value);

export const splitItemPath = (item: string): ItemPath => {
  const separator = item.lastIndexOf('.');
  return separator < 0 ? { list: item, key: null } : { list: item.slice(0, separator), key: item.slice(separator + 1) };
};

const elementOf = (def: RefDef, rest: string): string | null => {
  if (!def.loose) return rest || null;
  return rest.match(ELEMENT_KEY_PATTERN)?.[0] ?? null;
};

export const refCandidates = (def: RefDef, value: string): RefCandidate[] => {
  const { separator } = def;
  const whole: RefCandidate = { head: value, element: null };
  if (!separator) return [whole];
  const candidates = [whole];
  for (let index = value.lastIndexOf(separator); index > 0; index = value.lastIndexOf(separator, index - 1)) {
    candidates.push({ head: value.slice(0, index), element: elementOf(def, value.slice(index + separator.length)) });
  }
  return candidates;
};

export const matchesRefHead = (def: RefDef, id: string, data: unknown, head: string): boolean =>
  def.by ? readPath(data, def.by) === head : id === head;

const findEntityWhere = (bundle: Bundle, kinds: string[], value: string, matches: (entity: Entity, local: string) => boolean): Entity | undefined => {
  const separator = value.indexOf(ALIAS_SEPARATOR);
  const linked = separator > 0 ? bundle.linked[value.slice(0, separator)] : undefined;
  const local = linked ? value.slice(separator + 1) : value;
  for (const kind of kinds) {
    const candidates = linked ? (linked.entities[kind] ?? []) : entitiesOfKind(bundle, kind);
    const found = candidates.find((entity) => matches(entity, local));
    if (found) return found;
  }
  return undefined;
};

export const findEntity = (bundle: Bundle, kinds: string[], id: string): Entity | undefined =>
  findEntityWhere(bundle, kinds, id, (entity, local) => entity.id === local);

export const resolveRefTarget = (bundle: Bundle, def: RefDef, value: string): RefTarget | null => {
  if (!value || isAllowedRefValue(def, value)) return null;
  const kinds = refKinds(def);
  for (const candidate of refCandidates(def, value)) {
    const entity = findEntityWhere(bundle, kinds, candidate.head, (item, local) => matchesRefHead(def, item.id, item.data, local));
    if (entity) return { entity, element: candidate.element };
  }
  return null;
};

export const findReferenced = (bundle: Bundle, def: FieldDef | undefined, id: unknown): Entity | undefined => {
  if (!isRefDef(def) || typeof id !== 'string') return undefined;
  if (isSiblingItemRef(def)) return findEntity(bundle, refKinds(def), id);
  return resolveRefTarget(bundle, def, id)?.entity;
};

export const refOptionValues = (bundle: Bundle, def: RefDef): string[] => {
  const values = refKinds(def).flatMap((kind) =>
    entitiesOfKind(bundle, kind).map((entity) => (def.by ? readPath(entity.data, def.by) : entity.id)).filter((value): value is string => typeof value === 'string' && !!value),
  );
  return [...new Set([...values, ...(def.also ?? [])])];
};

export const siblingOwnerField = (def: RefDef, fields: Record<string, FieldDef>): string | null => {
  const kinds = refKinds(def);
  const found = Object.entries(fields).find(([, candidate]) => candidate.type === 'ref' && !candidate.item && refKinds(candidate).some((kind) => kinds.includes(kind)));
  return found ? found[0] : null;
};
