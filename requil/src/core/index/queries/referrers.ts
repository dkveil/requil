import { baseAddress } from '../address';
import type { EdgeRelation, ProjectIndex } from '../index.types';

const WEAK_RELATIONS = new Set<EdgeRelation>(['mention']);

export const referrersOf = (index: ProjectIndex, address: string): string[] => {
  const sources = (index.incoming.get(address) ?? [])
    .filter((edge) => !WEAK_RELATIONS.has(edge.rel))
    .map((edge) => baseAddress(edge.from))
    .filter((from) => from !== address);
  return [...new Set(sources)].sort();
};
