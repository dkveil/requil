import { formatItemAddress, parseAddress } from '../address';
import type { ProjectIndex } from '../index.types';
import { hasListItem } from '../item-value';
import { canonicalKindId } from '../virtual-nodes';
import { indexIds } from './index-ids';

export type IndexLinkResolution =
  | { status: 'found'; address: string; item: string | null }
  | { status: 'foreign'; address: string; alias: string }
  | { status: 'broken' };

const BROKEN: IndexLinkResolution = { status: 'broken' };

const found = (index: ProjectIndex, address: string, item: string | null): IndexLinkResolution => {
  if (!item) return { status: 'found', address, item: null };
  const nodes = index.nodes.filter((node) => node.address === address);
  return hasListItem(index.bundle, nodes, item) ? { status: 'found', address: formatItemAddress(address, item), item } : BROKEN;
};

export const resolveIndexLink = (index: ProjectIndex, target: string): IndexLinkResolution => {
  const { alias, kind, id, item } = parseAddress(target);
  if (alias) return (index.bundle.project.uses ?? []).some((use) => use.as === alias) ? { status: 'foreign', address: target, alias } : BROKEN;
  if (kind) {
    const address = canonicalKindId(index.bundle, indexIds(index), kind, id);
    return address && index.byAddress.has(address) ? found(index, address, item) : BROKEN;
  }
  const matches = index.entities.filter((entity) => entity.id === id);
  const [only] = matches;
  return matches.length === 1 && only ? found(index, only.address, item) : BROKEN;
};
