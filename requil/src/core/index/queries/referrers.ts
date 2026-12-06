import { childListHolders } from '@core/data';
import { baseAddress, formatAddress } from '../address';
import type { EdgeRelation, ProjectIndex } from '../index.types';

const WEAK_RELATIONS = new Set<EdgeRelation>(['mention']);

const CHILD_RELATION: EdgeRelation = 'child';

export type ReferrerOptions = { listedBy?: ReadonlySet<string> };

export const referrersOf = (index: ProjectIndex, address: string, { listedBy }: ReferrerOptions = {}): string[] => {
  const sources = (index.incoming.get(address) ?? [])
    .filter((edge) => !WEAK_RELATIONS.has(edge.rel))
    .filter((edge) => !(listedBy && edge.rel === CHILD_RELATION && listedBy.has(baseAddress(edge.from))))
    .map((edge) => baseAddress(edge.from))
    .filter((from) => from !== address);
  return [...new Set(sources)].sort();
};

export const deleteReferrersOf = (index: ProjectIndex, kind: string, id: string): string[] => {
  const listedBy = new Set(childListHolders(index.bundle, kind, id).map((holder) => formatAddress(holder.kind, holder.id)));
  return referrersOf(index, formatAddress(kind, id), { listedBy });
};
