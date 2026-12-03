import type { Bundle, EntityData } from '@core/model';

import type { RefDef } from './ref-target';

export type DataNode = { id: string; data: EntityData };

export const childrenField = (bundle: Bundle, kind: string): string | null => {
  const found = Object.entries(bundle.kinds[kind]?.fields ?? {}).find(([, def]) => def.type === 'children' && def.kind === kind);
  return found ? found[0] : null;
};

export const childIds = (node: DataNode, field: string): string[] => {
  const value = node.data[field];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
};

export const rootNodes = <T extends DataNode>(nodes: T[], field: string): T[] => {
  const nested = new Set(nodes.flatMap((node) => childIds(node, field)));
  return nodes.filter((node) => !nested.has(node.id));
};

export const walkDepthFirst = <T extends DataNode>(nodes: T[], field: string, accept: (node: T) => boolean = () => true): T[] => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const ordered: T[] = [];
  const seen = new Set<string>();
  const visit = (node: T) => {
    if (seen.has(node.id) || !accept(node)) return;
    seen.add(node.id);
    ordered.push(node);
    for (const id of childIds(node, field)) {
      const child = byId.get(id);
      if (child) visit(child);
    }
  };
  for (const root of rootNodes(nodes, field)) visit(root);
  return ordered;
};

export const parentRefFields = (bundle: Bundle, kind: string): [string, RefDef][] =>
  Object.entries(bundle.kinds[kind]?.fields ?? {}).flatMap(([field, def]): [string, RefDef][] => (def.type === 'ref' && def.parent ? [[field, def]] : []));
