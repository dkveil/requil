import { formatAddress, parseAddress } from '../address';
import { canonicalKindId } from '../virtual-nodes';
import { indexIds } from './index-ids';
import type { IndexEntity, ProjectIndex } from '../index.types';
import { compareText } from '../compare-text';
import { editDistance } from './edit-distance';
import { foldText } from './fold-text';

const SUGGESTION_LIMIT = 3;

export type AddressLookup = { entity: IndexEntity; item: string | null } | { error: string; suggestions: string[] };

export const suggestAddresses = (index: ProjectIndex, text: string, limit = SUGGESTION_LIMIT): string[] => {
  const { id } = parseAddress(text);
  const wanted = foldText(id);
  const sameId = index.entities.filter((entity) => entity.id === id).map((entity) => entity.address);
  const scored = index.entities
    .filter((entity) => entity.id !== id)
    .map((entity) => {
      const candidate = foldText(entity.id);
      const contains = candidate.includes(wanted) || wanted.includes(candidate);
      return { address: entity.address, score: contains ? 0 : editDistance(wanted, candidate) };
    })
    .sort((left, right) => left.score - right.score || compareText(left.address, right.address));
  return [...sameId, ...scored.map((item) => item.address)].slice(0, limit);
};

const notFound = (index: ProjectIndex, text: string, reason: string): AddressLookup => {
  const suggestions = suggestAddresses(index, text);
  const hint = suggestions.length ? ` Did you mean: ${suggestions.join(', ')}?` : '';
  return { error: `${reason} An address has the form kind/id.${hint}`, suggestions };
};

export const lookupAddress = (index: ProjectIndex, text: string): AddressLookup => {
  const { alias, kind, id, item } = parseAddress(text.trim());
  if (alias) return { error: `“${text}” is an entity of project “${alias}”: run the command on the directory of that project.`, suggestions: [] };
  if (kind) {
    const address = canonicalKindId(index.bundle, indexIds(index), kind, id);
    const entity = address ? index.byAddress.get(address) : undefined;
    return entity ? { entity, item } : notFound(index, text, `There is no entity “${formatAddress(kind, id)}”.`);
  }
  const matches = index.entities.filter((entity) => entity.id === id);
  const [only] = matches;
  if (matches.length === 1 && only) return { entity: only, item };
  if (matches.length > 1) return { error: `Id “${id}” is in several kinds: ${matches.map((entity) => entity.address).join(', ')}.`, suggestions: matches.map((entity) => entity.address) };
  return notFound(index, text, `There is no entity “${id}”.`);
};
