import { ALIAS_SEPARATOR, expandRefKinds, isVirtualKind, virtualEntities } from '@core/data';
import type { LintContext } from './lint-context';

export type RefResolution =
  | { status: 'found'; kind: string; id: string; data: Record<string, unknown> | null }
  | { status: 'missing' }
  | { status: 'alias-unknown'; alias: string }
  | { status: 'alias-unloaded'; alias: string };

export type RefMatcher = (id: string, data: Record<string, unknown>, value: string) => boolean;

const matchesId: RefMatcher = (id, _data, value) => id === value;

const findVirtual = (context: LintContext, kind: string, value: string, matches: RefMatcher): RefResolution => {
  const found = virtualEntities(context.bundle, kind).find((entity) => matches(entity.id, entity.data, value));
  return found ? { status: 'found', kind, id: found.id, data: found.data } : { status: 'missing' };
};

const findLocal = (context: LintContext, kinds: string[], value: string, matches: RefMatcher): RefResolution => {
  for (const kind of expandRefKinds(context.bundle, kinds)) {
    if (isVirtualKind(kind)) {
      const virtual = findVirtual(context, kind, value, matches);
      if (virtual.status === 'found') return virtual;
      continue;
    }
    const byId = context.registry.get(kind);
    if (!byId) continue;
    const exact = matches === matchesId ? byId.get(value) : undefined;
    if (exact) return { status: 'found', kind, id: value, data: exact.data };
    if (matches === matchesId) continue;
    for (const [id, entry] of byId) if (matches(id, entry.data, value)) return { status: 'found', kind, id, data: entry.data };
  }
  return { status: 'missing' };
};

const findLinked = (context: LintContext, alias: string, kinds: string[], value: string, matches: RefMatcher): RefResolution => {
  const uses = context.bundle.project.uses ?? [];
  if (!uses.some((use) => use.as === alias)) return { status: 'alias-unknown', alias };
  const linked = context.bundle.linked[alias];
  if (!linked) return { status: 'alias-unloaded', alias };
  for (const kind of kinds) {
    const found = linked.entities[kind]?.find((entity) => matches(entity.id, entity.data, value));
    if (found) return { status: 'found', kind, id: found.id, data: found.data };
  }
  return { status: 'missing' };
};

export const resolveRef = (context: LintContext, kinds: string[], value: string, matches: RefMatcher = matchesId): RefResolution => {
  const separator = value.indexOf(ALIAS_SEPARATOR);
  if (separator > 0) return findLinked(context, value.slice(0, separator), kinds, value.slice(separator + 1), matches);
  return findLocal(context, kinds, value, matches);
};
