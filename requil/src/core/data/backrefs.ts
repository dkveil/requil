import type { Bundle } from '@core/model';

import { collectRefs, type FoundRef } from './collect-refs';
import { ALIAS_SEPARATOR } from './entities';
import type { DataNode } from './hierarchy';
import { readPath } from './path';
import { resolveRefTarget } from './ref-target';

const KEY_SEPARATOR = ':';

export type Backref = { kind: string; id: string; path: string };

export type BackrefIndex = Map<string, Backref[]>;

export type BackrefSource = Record<string, DataNode[]>;

export const entityKey = (kind: string, id: string) => `${kind}${KEY_SEPARATOR}${id}`;

export const baseBackrefSource = (bundle: Bundle, isOn: (item: unknown) => boolean): BackrefSource =>
  Object.fromEntries(Object.entries(bundle.entities).map(([kind, list]) => [kind, list.filter((entity) => isOn(entity))]));

const resolvedKeys = (bundle: Bundle, ref: FoundRef): string[] => {
  if (ref.value.includes(ALIAS_SEPARATOR)) return [];
  if (ref.def && (ref.def.by || ref.def.separator || ref.def.also)) {
    const target = resolveRefTarget(bundle, ref.def, ref.value);
    return target ? [entityKey(target.entity.kind, target.entity.id)] : [];
  }
  return ref.kinds.filter((targetKind) => bundle.entities[targetKind]?.some((target) => target.id === ref.value)).map((targetKind) => entityKey(targetKind, ref.value));
};

export const buildBackrefIndex = (bundle: Bundle, source: BackrefSource): BackrefIndex => {
  const index: BackrefIndex = new Map();
  for (const [kind, nodes] of Object.entries(source)) {
    const kindDef = bundle.kinds[kind];
    if (!kindDef) continue;
    for (const node of nodes) {
      for (const ref of collectRefs(kindDef, node.data)) {
        for (const key of resolvedKeys(bundle, ref)) {
          const list = index.get(key) ?? [];
          if (!list.some((item) => item.kind === kind && item.id === node.id)) list.push({ kind, id: node.id, path: ref.path });
          index.set(key, list);
        }
      }
    }
  }
  return index;
};

export const mentionsId = (value: unknown, id: string): boolean => (Array.isArray(value) ? value.includes(id) : value === id);

export const referringNodes = <T extends DataNode>(nodes: T[], field: string, id: string): T[] =>
  nodes.filter((node) => {
    const value = readPath(node.data, field);
    return Array.isArray(value) && value.includes(id);
  });
