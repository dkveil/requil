import { formatItemAddress, parseAddress } from '../address';
import type { EdgeRelation, IndexEdge, ProjectIndex } from '../index.types';
import { matchesKind } from './query-kinds';

export type EdgeDirection = 'in' | 'out' | 'both';

export type EdgesOfOptions = { direction?: EdgeDirection; rel?: EdgeRelation | null; item?: string | null; kind?: string | null };

const ITEM_PATH_SEPARATOR = '.';

const wholeEntityFirst = (edges: IndexEdge[], address: string): IndexEdge[] => [
  ...edges.filter((edge) => edge.to === address),
  ...edges.filter((edge) => edge.to !== address),
];

export const isItemPath = (path: string, item: string) => path === item || path.startsWith(`${item}${ITEM_PATH_SEPARATOR}`);

const kindOfAddress = (address: string) => {
  const { alias, kind } = parseAddress(address);
  return alias ? `${alias}:${kind ?? ''}` : (kind ?? '');
};

export const incomingEdges = (index: ProjectIndex, address: string, item: string | null = null): IndexEdge[] => {
  const all = (index.incoming.get(address) ?? []).filter((edge) => edge.from !== address);
  return item ? all.filter((edge) => edge.to === formatItemAddress(address, item)) : all;
};

export const outgoingEdges = (index: ProjectIndex, address: string, item: string | null = null): IndexEdge[] => {
  const all = index.outgoing.get(address) ?? [];
  return item ? all.filter((edge) => isItemPath(edge.path, item)) : all;
};

export const edgesOf = (index: ProjectIndex, address: string, { direction = 'both', rel = null, item = null, kind = null }: EdgesOfOptions = {}): IndexEdge[] => {
  const incoming = direction === 'out' ? [] : wholeEntityFirst(item ? incomingEdges(index, address, item) : (index.incoming.get(address) ?? []), address);
  const outgoing = direction === 'in' ? [] : outgoingEdges(index, address, item);
  const all = [...outgoing, ...incoming.filter((edge) => edge.from !== address || direction === 'in')];
  return all.filter((edge) => {
    if (rel && edge.rel !== rel) return false;
    if (!kind) return true;
    const other = edge.from === address ? edge.to : edge.from;
    return matchesKind(index.bundle, kindOfAddress(other), kind);
  });
};
