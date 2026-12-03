import type { EntityData, FieldDef } from '@core/model';
import { isAllowedRefValue, isRecord, isSiblingItemRef, matchesRefHead, readPath, refCandidates, refKinds, siblingOwnerField, splitItemPath, type RefDef } from '@core/data';
import { report, type LintContext } from './lint-context';
import { resolveRef, type RefMatcher, type RefResolution } from './resolve-ref';

export type Siblings = { data: Record<string, unknown>; fields: Record<string, FieldDef> };

type FoundResolution = Extract<RefResolution, { status: 'found' }>;

const WORD_PATTERN = '[\\p{L}\\p{N}_-]+';
const REGEXP_SPECIAL_PATTERN = /[.*+?^${}()|[\]\\]/g;

const reportUnresolved = (context: LintContext, resolution: RefResolution, kinds: string[], value: string, path: string, by?: string) => {
  if (resolution.status === 'alias-unknown') report(context, 'error', 'ref-alias', path, `nieznany alias projektu „${resolution.alias}” (brak w uses).`);
  else if (resolution.status === 'alias-unloaded') report(context, 'warning', 'ref-alias-unloaded', path, `projekt „${resolution.alias}” nie został wczytany, odwołanie niesprawdzone.`);
  else if (by) report(context, 'error', 'ref-missing', path, `brak bytu rodzaju ${kinds.join(' | ')} z polem ${by} równym „${value}”.`);
  else report(context, 'error', 'ref-missing', path, `brak bytu „${value}” rodzaju ${kinds.join(' | ')}.`);
};

export const checkRefValue = (context: LintContext, kinds: string[], value: unknown, path: string) => {
  if (typeof value !== 'string' || !value) {
    report(context, 'error', 'ref-type', path, 'odwołanie musi być niepustym id.');
    return null;
  }
  const resolution = resolveRef(context, kinds, value);
  if (resolution.status === 'found') return resolution;
  reportUnresolved(context, resolution, kinds, value, path);
  return null;
};

const escapeRegExp = (text: string) => text.replace(REGEXP_SPECIAL_PATTERN, (char) => `\\${char}`);

const looksLikeCompound = (value: string, separator: string) => new RegExp(`^${WORD_PATTERN}${escapeRegExp(separator)}${WORD_PATTERN}$`, 'u').test(value);

const isAnyEntityId = (context: LintContext, id: string) => [...context.registry.values()].some((byId) => byId.has(id));

const byMatchCount = (context: LintContext, def: RefDef, kinds: string[], head: string) =>
  kinds.reduce((count, kind) => count + [...(context.registry.get(kind)?.entries() ?? [])].filter(([id, entry]) => matchesRefHead(def, id, entry.data, head)).length, 0);

const reportLooseSuspect = (context: LintContext, def: RefDef, value: string, path: string) => {
  const { separator } = def;
  if (!separator || !looksLikeCompound(value, separator)) return;
  const head = value.slice(0, value.indexOf(separator));
  if (isAnyEntityId(context, head)) return;
  report(context, 'warning', 'ref-loose-suspect', path, `„${value}” wygląda jak odwołanie (id${separator}element), ale „${head}” nie jest id żadnego bytu; literówka?`);
};

const listHasItem = (list: unknown, key: string | null, value: string) =>
  Array.isArray(list) && list.some((entry) => (key && isRecord(entry) ? entry[key] === value : entry === value));

const keyedMapAdds = (context: LintContext, data: EntityData, kindId: string, kinds: string[], ownerId: string, key: string | null, value: string) =>
  Object.entries(context.bundle.kinds[kindId]?.fields ?? {}).some(([name, def]) => {
    if (def.type !== 'map' || !def.keys || !kinds.includes(def.keys.kind)) return false;
    const map = data[name];
    return isRecord(map) && listHasItem(map[ownerId], key, value);
  });

const addedByOwnEntity = (context: LintContext, kinds: string[], ownerId: string, key: string | null, value: string) =>
  keyedMapAdds(context, context.entity.data, context.entity.kind, kinds, ownerId, key, value);

const addedByAnyEntity = (context: LintContext, kinds: string[], ownerId: string, key: string | null, value: string) =>
  Object.entries(context.bundle.entities).some(([kindId, list]) => list.some((entity) => keyedMapAdds(context, entity.data, kindId, kinds, ownerId, key, value)));

const checkItemRef = (context: LintContext, def: RefDef, item: string, value: string, path: string, siblings: Siblings | null) => {
  const ownerField = siblings ? siblingOwnerField(def, siblings.fields) : null;
  const ownerId = ownerField && siblings ? siblings.data[ownerField] : null;
  if (typeof ownerId !== 'string') {
    report(context, 'error', 'ref-item-owner', path, 'odwołanie do elementu wymaga obok pola ref wskazującego byt.');
    return;
  }
  const resolution = resolveRef(context, refKinds(def), ownerId);
  if (resolution.status !== 'found' || !resolution.data) return;
  const { list, key } = splitItemPath(item);
  if (listHasItem(readPath(resolution.data, list), key, value)) return;
  if (addedByOwnEntity(context, refKinds(def), ownerId, key, value)) return;
  report(context, 'warning', 'ref-item-missing', path, `„${ownerId}” nie ma elementu „${value}” w ${list} (może go dopisywać nakładka).`);
};

const checkElement = (context: LintContext, def: RefDef, found: FoundResolution, element: string | null, path: string) => {
  if (!element || !def.item || !found.data) return;
  const { list, key } = splitItemPath(def.item);
  if (listHasItem(readPath(found.data, list), key, element)) return;
  if (addedByAnyEntity(context, refKinds(def), found.id, key, element)) return;
  report(context, 'warning', 'ref-item-missing', path, `„${found.id}” nie ma elementu „${element}” w ${list} (może go dopisywać nakładka).`);
};

const checkCompoundRef = (context: LintContext, def: RefDef, value: unknown, path: string) => {
  if (typeof value !== 'string' || !value) {
    report(context, 'error', 'ref-type', path, 'odwołanie musi być niepustym tekstem.');
    return;
  }
  const kinds = refKinds(def);
  const matches: RefMatcher | undefined = def.by ? (id, data, head) => matchesRefHead(def, id, data, head) : undefined;
  let firstFailure: RefResolution | null = null;
  for (const candidate of refCandidates(def, value)) {
    const resolution = resolveRef(context, kinds, candidate.head, matches);
    if (resolution.status === 'found') {
      if (def.by && byMatchCount(context, def, kinds, candidate.head) > 1) {
        report(context, 'error', 'ref-by-ambiguous', path, `wartość „${candidate.head}” pola ${def.by} powtarza się w rodzaju ${kinds.join(' | ')}; odwołanie jest niejednoznaczne.`);
      }
      checkElement(context, def, resolution, candidate.element, path);
      return;
    }
    firstFailure ??= resolution;
  }
  if (def.loose) {
    reportLooseSuspect(context, def, value, path);
    return;
  }
  if (!firstFailure) return;
  reportUnresolved(context, firstFailure, kinds, value, path, def.by);
};

export const checkRef = (context: LintContext, def: RefDef, value: unknown, path: string, siblings: Siblings | null) => {
  if (def.item && isSiblingItemRef(def)) {
    if (typeof value !== 'string' || !value) {
      report(context, 'error', 'ref-type', path, 'odwołanie musi być niepustym tekstem.');
      return;
    }
    checkItemRef(context, def, def.item, value, path, siblings);
    return;
  }
  if (typeof value === 'string' && isAllowedRefValue(def, value)) return;
  if (def.loose && value === '') return;
  if (!def.by && !def.separator && !def.loose) {
    checkRefValue(context, refKinds(def), value, path);
    return;
  }
  checkCompoundRef(context, def, value, path);
};
