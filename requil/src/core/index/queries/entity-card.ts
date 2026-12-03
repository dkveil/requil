import { countLabel } from '@core/data';

import { baseAddress, formatItemAddress, parseAddress } from '../address';
import type { IndexEdge, IndexEmbedding, IndexEntity, ProjectIndex } from '../index.types';
import { incomingEdges, outgoingEdges } from './edges-of';

export const CARD_GROUP_LIMIT = 12;

export type CardDirection = 'in' | 'out';

export type CardGroup = { direction: CardDirection; rel: string; kind: string; total: number; addresses: string[] };

export type EntityCard = {
  entity: IndexEntity;
  item: string | null;
  ancestors: string[];
  children: string[];
  outgoing: CardGroup[];
  incoming: CardGroup[];
  embeddings: IndexEmbedding[];
  impactLines: number;
};

const kindOf = (address: string) => {
  const { alias, kind } = parseAddress(address);
  return alias ? `${alias}:${kind ?? ''}` : (kind ?? '');
};

const groupEdges = (edges: IndexEdge[], direction: CardDirection, other: (edge: IndexEdge) => string, limit: number): CardGroup[] => {
  const groups = new Map<string, CardGroup>();
  for (const edge of edges) {
    const address = other(edge);
    const kind = kindOf(address);
    const key = `${edge.rel}\t${kind}`;
    const group = groups.get(key) ?? { direction, rel: edge.rel, kind, total: 0, addresses: [] };
    if (!group.addresses.includes(address)) {
      group.total += 1;
      if (group.addresses.length < limit) group.addresses.push(address);
    }
    groups.set(key, group);
  }
  return [...groups.values()];
};

export const buildEntityCard = (index: ProjectIndex, entity: IndexEntity, limit = CARD_GROUP_LIMIT, item: string | null = null): EntityCard => {
  const row = item ? null : index.treeByAddress.get(entity.address);
  const outgoing = outgoingEdges(index, entity.address, item).filter((edge) => edge.rel !== 'child');
  const incoming = incomingEdges(index, entity.address, item).filter((edge) => edge.rel !== 'child');
  return {
    entity,
    item,
    ancestors: row?.ancestors ?? [],
    children: row?.children ?? [],
    outgoing: groupEdges(outgoing, 'out', (edge) => (edge.rel === 'item' ? edge.to : baseAddress(edge.to)), limit),
    incoming: groupEdges(incoming, 'in', (edge) => edge.from, limit),
    embeddings: entity.embeddings ?? [],
    impactLines: item ? 0 : index.impact.filter((line) => line.switch === entity.address).length,
  };
};

const cardAddress = (card: EntityCard) => (card.item ? formatItemAddress(card.entity.address, card.item) : card.entity.address);

const groupLine = (card: EntityCard, group: CardGroup) => {
  const hidden = group.total - group.addresses.length;
  const more = hidden > 0 ? ` and ${hidden} more (rest: requil refs . ${cardAddress(card)} --${group.direction} --rel ${group.rel} --kind ${group.kind})` : '';
  return `  ${group.rel} ${group.kind} (${group.total}): ${group.addresses.join(', ')}${more}`;
};

const childrenLine = (card: EntityCard, limit: number) => {
  const { children } = card;
  const more = children.length > limit ? ` and ${children.length - limit} more (rest: requil subtree . ${card.entity.address} --depth 1 --offset ${limit + 1})` : '';
  return `children (${children.length}): ${children.slice(0, limit).join(', ')}${more}`;
};

const embeddingLine = (embedding: IndexEmbedding) =>
  `  ${embedding.owner} (${embedding.path}, file ${embedding.file})${embedding.condition ? ` condition ${embedding.condition}` : ''}: ${embedding.summary || '(no summary)'}`;

const fileLines = (card: EntityCard): string[] => {
  const { entity, embeddings } = card;
  const isSingleEmbedding = !!entity.owner && embeddings.length === 1;
  if (!embeddings.length || isSingleEmbedding) return [entity.owner ? `file: ${entity.file} (embedded in ${entity.owner})` : `file: ${entity.file}`];
  const head = entity.owner ? [`embeddings (${embeddings.length}; content of each: requil show . ${entity.address}):`] : [`file: ${entity.file}`, `overlays (${embeddings.length}; content: requil show . ${entity.address}):`];
  return [...head, ...embeddings.map(embeddingLine)];
};

export const formatEntityCard = (card: EntityCard, limit = CARD_GROUP_LIMIT): string[] => {
  const { entity } = card;
  const lines = [`address: ${cardAddress(card)}`, `summary: ${entity.summary || '(none)'}`];
  if (entity.state) lines.push(`state: ${entity.state}`);
  if (entity.condition) lines.push(`condition: ${entity.condition}${entity.condition.includes('^') ? ' (^ = from an ancestor)' : ''}`);
  lines.push(...fileLines(card));
  if (card.ancestors.length) lines.push(`ancestors: ${card.ancestors.join(' > ')}`);
  if (card.children.length) lines.push(childrenLine(card, limit));
  if (card.outgoing.length) lines.push('points to:', ...card.outgoing.map((group) => groupLine(card, group)));
  if (card.incoming.length) lines.push('referenced by:', ...card.incoming.map((group) => groupLine(card, group)));
  if (card.impactLines) lines.push(`switch impact: ${countLabel(card.impactLines, 'line')} (requil impact . ${entity.id})`);
  return lines;
};
