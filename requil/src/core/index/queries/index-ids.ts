import type { ProjectIndex } from '../index.types';

const idsCache = new WeakMap<ProjectIndex, Map<string, Set<string>>>();

export const indexIds = (index: ProjectIndex): Map<string, Set<string>> => {
  const cached = idsCache.get(index);
  if (cached) return cached;
  const ids = new Map<string, Set<string>>();
  for (const entity of index.entities) {
    const set = ids.get(entity.kind) ?? new Set<string>();
    set.add(entity.id);
    ids.set(entity.kind, set);
  }
  idsCache.set(index, ids);
  return ids;
};
