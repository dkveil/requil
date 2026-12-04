import { expandRefKinds, isAllowedRefValue, isRecord, matchesRefHead, refCandidates, refKinds, splitItemPath, type RefDef } from '@core/data';
import type { Bundle } from '@core/model';

import { formatAddress, formatItemAddress, formatLinkedAddress, splitAlias } from './address';
import type { IndexNode } from './index.types';

export type NodeRegistry = {
  bundle: Bundle;
  ids: Map<string, Set<string>>;
  nodesByKind: Map<string, IndexNode[]>;
  nodesByAddress: Map<string, IndexNode[]>;
  addresses: Set<string>;
  switchKind: string | null;
};

const SWITCH_KIND_KEY = 'kind';

export const readSwitchKind = (bundle: Bundle): string | null => {
  const config = bundle.switchesConfig;
  const kind = isRecord(config) ? config[SWITCH_KIND_KEY] : null;
  return typeof kind === 'string' && bundle.kinds[kind] ? kind : null;
};

const pushTo = <T>(map: Map<string, T[]>, key: string, value: T) => {
  const list = map.get(key) ?? [];
  list.push(value);
  map.set(key, list);
};

export const createNodeRegistry = (bundle: Bundle, nodes: IndexNode[]): NodeRegistry => {
  const ids = new Map<string, Set<string>>();
  const nodesByKind = new Map<string, IndexNode[]>();
  const nodesByAddress = new Map<string, IndexNode[]>();
  for (const node of nodes) {
    const set = ids.get(node.kind) ?? new Set<string>();
    set.add(node.id);
    ids.set(node.kind, set);
    pushTo(nodesByKind, node.kind, node);
    pushTo(nodesByAddress, node.address, node);
  }
  return { bundle, ids, nodesByKind, nodesByAddress, addresses: new Set(nodes.map((node) => node.address)), switchKind: readSwitchKind(bundle) };
};

const linkedTarget = (registry: NodeRegistry, alias: string, kinds: string[], id: string) => {
  const linked = registry.bundle.linked[alias];
  const kind = kinds.find((candidate) => linked?.entities[candidate]?.some((entity) => entity.id === id));
  return kind ? formatLinkedAddress(alias, kind, id) : null;
};

export const resolveTarget = (registry: NodeRegistry, kinds: string[], value: string): string | null => {
  const { alias, id } = splitAlias(value);
  if (alias) return linkedTarget(registry, alias, kinds, id);
  const kind = expandRefKinds(registry.bundle, kinds).find((candidate) => registry.ids.get(candidate)?.has(id));
  return kind ? formatAddress(kind, id) : null;
};

const matchNode = (registry: NodeRegistry, def: RefDef, kinds: string[], head: string): string | null => {
  const { alias, id } = splitAlias(head);
  if (alias) {
    const linked = registry.bundle.linked[alias];
    for (const kind of kinds) {
      const found = linked?.entities[kind]?.find((entity) => matchesRefHead(def, entity.id, entity.data, id));
      if (found) return formatLinkedAddress(alias, kind, found.id);
    }
    return null;
  }
  for (const kind of expandRefKinds(registry.bundle, kinds)) {
    const found = registry.nodesByKind.get(kind)?.find((node) => matchesRefHead(def, node.id, node.data, id));
    if (found) return found.address;
  }
  return null;
};

const isPlainRef = (def: RefDef) => !def.by && !def.separator && !def.also && !def.loose;

export const resolveRefAddress = (registry: NodeRegistry, def: RefDef, value: string): string | null => {
  const kinds = refKinds(def);
  if (isPlainRef(def)) return resolveTarget(registry, kinds, value);
  if (isAllowedRefValue(def, value)) return null;
  for (const candidate of refCandidates(def, value)) {
    const address = matchNode(registry, def, kinds, candidate.head);
    if (!address) continue;
    return candidate.element && def.item ? formatItemAddress(address, `${splitItemPath(def.item).list}.${candidate.element}`) : address;
  }
  return def.loose || def.by ? null : resolveTarget(registry, kinds, value);
};
