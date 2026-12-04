import { kindObjectDef } from '@core/data';
import { baseAddress, formatAddress, parseAddress, type IndexEdge, type IndexNode, type ProjectIndex } from '@core/index';
import type { Bundle } from '@core/model';
import { render } from '@core/template';

export type RelationDirection = 'out' | 'in';

export type RelationEnd = { address: string; kind: string; id: string; alias: string | null; element: string | null; path: string; title: string };

export type RelationGroup = { direction: RelationDirection; rel: string; kind: string; alias: string | null; total: number; ends: RelationEnd[] };

const DEFAULT_TITLE = ['{name}', '{title}', '{id}'];
const MENTION_RELATION = 'mention';

const nodeCache = new WeakMap<ProjectIndex, Map<string, IndexNode>>();

const nodesOf = (index: ProjectIndex): Map<string, IndexNode> => {
  const cached = nodeCache.get(index);
  if (cached) return cached;
  const byAddress = new Map<string, IndexNode>();
  for (const node of index.nodes) if (!byAddress.has(node.address)) byAddress.set(node.address, node);
  nodeCache.set(index, byAddress);
  return byAddress;
};

const titleOf = (bundle: Bundle, node: IndexNode | undefined, fallback: string): string => {
  if (!node) return fallback;
  return render(DEFAULT_TITLE, { bundle, scope: { value: node.data, def: kindObjectDef(bundle, node.kind) } }) || node.id;
};

const toEnd = (bundle: Bundle, index: ProjectIndex, address: string, path: string): RelationEnd => {
  const { alias, kind, id, item } = parseAddress(address);
  const base = baseAddress(address);
  return { address, kind: kind ?? '', id, alias, element: item, path, title: titleOf(bundle, alias ? undefined : nodesOf(index).get(base), id) };
};

export const addressTitle = (bundle: Bundle, index: ProjectIndex, address: string): string => {
  const { id } = parseAddress(address);
  return titleOf(bundle, nodesOf(index).get(baseAddress(address)), id);
};

const otherEnd = (edge: IndexEdge, direction: RelationDirection) => (direction === 'out' ? edge.to : edge.from);

const groupKey = (direction: RelationDirection, edge: IndexEdge, end: RelationEnd) => `${direction}\t${edge.rel}\t${end.alias ?? ''}\t${end.kind}`;

const collectGroups = (bundle: Bundle, index: ProjectIndex, edges: IndexEdge[], direction: RelationDirection, groups: Map<string, RelationGroup>) => {
  for (const edge of edges) {
    const end = toEnd(bundle, index, otherEnd(edge, direction), edge.path);
    const key = groupKey(direction, edge, end);
    const group = groups.get(key) ?? { direction, rel: edge.rel, kind: end.kind, alias: end.alias, total: 0, ends: [] };
    groups.set(key, group);
    if (group.ends.some((item) => item.address === end.address)) continue;
    group.total += 1;
    group.ends.push(end);
  }
};

export const relationGroups = (bundle: Bundle, index: ProjectIndex, kind: string, id: string): RelationGroup[] => {
  const address = formatAddress(kind, id);
  const outgoing = index.outgoing.get(address) ?? [];
  const incoming = (index.incoming.get(address) ?? []).filter((edge) => edge.from !== address);
  const groups = new Map<string, RelationGroup>();
  collectGroups(bundle, index, outgoing, 'out', groups);
  collectGroups(bundle, index, incoming, 'in', groups);
  return [...groups.values()];
};

export const isMentionGroup = (group: RelationGroup) => group.rel === MENTION_RELATION;
