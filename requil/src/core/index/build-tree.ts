import { parentRefFields } from '@core/data';
import type { Bundle } from '@core/model';

import type { RawEdge } from './collect-edges';
import type { IndexNode, TreeRow } from './index.types';
import { type NodeRegistry, resolveRefAddress } from './node-registry';

type ParentPair = { parent: string; child: string };

const hasChildrenField = (bundle: Bundle, kind: string) => Object.values(bundle.kinds[kind]?.fields ?? {}).some((def) => def.type === 'children');

const parentPairs = (registry: NodeRegistry, nodes: IndexNode[]): ParentPair[] =>
  nodes.flatMap((node) =>
    parentRefFields(registry.bundle, node.kind).flatMap(([field, def]) => {
      const value = node.data[field];
      const parent = typeof value === 'string' && value ? resolveRefAddress(registry, def, value) : null;
      return parent && registry.addresses.has(parent) ? [{ parent, child: node.address }] : [];
    }),
  );

const childrenMap = (pairs: ParentPair[]) => {
  const children = new Map<string, string[]>();
  for (const { parent, child } of pairs) {
    const list = children.get(parent) ?? [];
    if (!list.includes(child)) list.push(child);
    children.set(parent, list);
  }
  return children;
};

const parentKinds = (bundle: Bundle) =>
  new Set(Object.keys(bundle.kinds).flatMap((kind) => parentRefFields(bundle, kind).flatMap(([, def]) => [...(def.kind ? [def.kind] : []), ...(def.kinds ?? [])])));

const isHierarchyKind = (bundle: Bundle, kind: string, parents: Set<string>) =>
  hasChildrenField(bundle, kind) || parentRefFields(bundle, kind).length > 0 || parents.has(kind);

export const buildTree = (registry: NodeRegistry, nodes: IndexNode[], edges: RawEdge[]): TreeRow[] => {
  const { bundle } = registry;
  const childEdges = edges.filter((edge) => edge.rel === 'child').map((edge) => ({ parent: edge.from, child: edge.to }));
  const children = childrenMap([...childEdges, ...parentPairs(registry, nodes)]);
  const known = new Set(nodes.map((node) => node.address));
  const nested = new Set([...children.values()].flat());
  const parents = parentKinds(bundle);
  const members = [...new Set(nodes.filter((node) => isHierarchyKind(bundle, node.kind, parents) || nested.has(node.address) || children.has(node.address)).map((node) => node.address))];
  const rows: TreeRow[] = [];
  const seen = new Set<string>();
  const visit = (address: string, ancestors: string[]) => {
    if (seen.has(address) || !known.has(address)) return;
    seen.add(address);
    const childAddresses = (children.get(address) ?? []).filter((child) => known.has(child));
    rows.push({ address, depth: ancestors.length, ancestors, children: childAddresses });
    for (const child of childAddresses) visit(child, [...ancestors, address]);
  };
  for (const root of members.filter((address) => !nested.has(address))) visit(root, []);
  for (const address of members) visit(address, []);
  return rows;
};
