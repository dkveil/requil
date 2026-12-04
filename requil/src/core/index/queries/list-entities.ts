import type { IndexEntity, ProjectIndex } from '../index.types';
import { matchesKind } from './query-kinds';

export type ListedEntity = { address: string; summary: string };

export type ListEntitiesResult = { entities: ListedEntity[]; error: null } | { entities: null; error: string };

const knownKinds = (index: ProjectIndex) => [...new Set(index.entities.map((entity) => entity.kind))].sort();

export const listEntities = (index: ProjectIndex, kinds: string[], kind: string): ListEntitiesResult => {
  if (!kinds.includes(kind)) {
    const available = [...new Set([...kinds, ...knownKinds(index)])].sort();
    return { entities: null, error: `There is no kind “${kind}”. Kinds: ${available.join(', ')}.` };
  }
  const entities = index.entities
    .filter((entity: IndexEntity) => matchesKind(index.bundle, entity.kind, kind))
    .map((entity) => ({ address: entity.address, summary: entity.summary }));
  return { entities, error: null };
};
