import { FEATURE_TARGET } from '@core/data';

import { formatAddress, formatItemAddress, formatLinkedAddress, parseAddress } from './address';
import type { RawEdge } from './collect-edges';
import { compareText } from './compare-text';
import type { BrokenLink, IndexNode } from './index.types';
import { hasListItem } from './item-value';
import type { NodeRegistry } from './node-registry';
import { parseWikilinks, proseTexts } from './prose';
import { featureAddress } from './virtual-nodes';

type LinkResolution = { address: string } | { reason: BrokenLink['reason']; candidates: string[] };

const kindsWithId = (registry: NodeRegistry, id: string) =>
  [...registry.ids.entries()].filter(([, ids]) => ids.has(id)).map(([kind]) => kind).sort(compareText);

const withItem = (address: string, item: string | null) => (item ? formatItemAddress(address, item) : address);

const resolveLinked = (registry: NodeRegistry, alias: string, kind: string | null, id: string, item: string | null): LinkResolution => {
  if (!(registry.bundle.project.uses ?? []).some((use) => use.as === alias)) return { reason: 'alias-unknown', candidates: (registry.bundle.project.uses ?? []).map((use) => use.as) };
  const linked = registry.bundle.linked[alias];
  const kinds = kind ? [kind] : Object.keys(linked?.entities ?? {}).sort(compareText);
  const found = kinds.filter((candidate) => linked?.entities[candidate]?.some((entity) => entity.id === id));
  const [only] = found;
  if (found.length === 1 && only) return { address: withItem(formatLinkedAddress(alias, only, id), item) };
  if (!linked) return { reason: 'missing', candidates: [] };
  return found.length ? { reason: 'ambiguous', candidates: found.map((candidate) => formatLinkedAddress(alias, candidate, id)) } : { reason: 'missing', candidates: [] };
};

const localTarget = (registry: NodeRegistry, address: string, item: string | null): LinkResolution => {
  if (!item) return { address };
  const nodes = registry.nodesByAddress.get(address) ?? [];
  if (hasListItem(registry.bundle, nodes, item)) return { address: withItem(address, item) };
  return { reason: 'item-missing', candidates: [address] };
};

export const resolveLink = (registry: NodeRegistry, target: string): LinkResolution => {
  const { alias, kind, id, item } = parseAddress(target);
  if (alias) return resolveLinked(registry, alias, kind, id, item);
  if (kind === FEATURE_TARGET) {
    const address = featureAddress(registry.bundle, registry.ids, id);
    return address ? localTarget(registry, address, item) : { reason: 'missing', candidates: [] };
  }
  if (kind) {
    const address = formatAddress(kind, id);
    if (registry.addresses.has(address)) return localTarget(registry, address, item);
    return { reason: 'missing', candidates: kindsWithId(registry, id).map((candidate) => formatAddress(candidate, id)) };
  }
  const kinds = kindsWithId(registry, id);
  const [only] = kinds;
  if (kinds.length === 1 && only) return localTarget(registry, formatAddress(only, id), item);
  return { reason: kinds.length ? 'ambiguous' : 'missing', candidates: kinds.map((candidate) => formatAddress(candidate, id)) };
};

export const nodeLinks = (registry: NodeRegistry, node: IndexNode) => {
  const edges: RawEdge[] = [];
  const broken: BrokenLink[] = [];
  for (const { path, text } of proseTexts(registry.bundle, node)) {
    for (const link of parseWikilinks(text)) {
      const resolved = resolveLink(registry, link.target);
      if ('address' in resolved) edges.push({ from: node.address, path, rel: 'link', to: resolved.address, node, local: [] });
      else broken.push({ from: node.address, path, target: link.target, ...resolved });
    }
  }
  return { edges, broken };
};
