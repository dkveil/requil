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
  const more = hidden > 0 ? ` i jeszcze ${hidden} (reszta: bp refs . ${cardAddress(card)} --${group.direction} --rel ${group.rel} --kind ${group.kind})` : '';
  return `  ${group.rel} ${group.kind} (${group.total}): ${group.addresses.join(', ')}${more}`;
};

const childrenLine = (card: EntityCard, limit: number) => {
  const { children } = card;
  const more = children.length > limit ? ` i jeszcze ${children.length - limit} (reszta: bp subtree . ${card.entity.address} --depth 1 --offset ${limit + 1})` : '';
  return `dzieci (${children.length}): ${children.slice(0, limit).join(', ')}${more}`;
};

const embeddingLine = (embedding: IndexEmbedding) =>
  `  ${embedding.owner} (${embedding.path}, plik ${embedding.file})${embedding.condition ? ` warunek ${embedding.condition}` : ''}: ${embedding.summary || '(brak opisu)'}`;

const fileLines = (card: EntityCard): string[] => {
  const { entity, embeddings } = card;
  const isSingleEmbedding = !!entity.owner && embeddings.length === 1;
  if (!embeddings.length || isSingleEmbedding) return [entity.owner ? `plik: ${entity.file} (osadzony w ${entity.owner})` : `plik: ${entity.file}`];
  const head = entity.owner ? [`osadzenia (${embeddings.length}; treść każdego: bp show . ${entity.address}):`] : [`plik: ${entity.file}`, `nakładki (${embeddings.length}; treść: bp show . ${entity.address}):`];
  return [...head, ...embeddings.map(embeddingLine)];
};

export const formatEntityCard = (card: EntityCard, limit = CARD_GROUP_LIMIT): string[] => {
  const { entity } = card;
  const lines = [`adres: ${cardAddress(card)}`, `opis: ${entity.summary || '(brak)'}`];
  if (entity.state) lines.push(`stan: ${entity.state}`);
  if (entity.condition) lines.push(`warunek: ${entity.condition}${entity.condition.includes('^') ? ' (^ = po przodku)' : ''}`);
  lines.push(...fileLines(card));
  if (card.ancestors.length) lines.push(`przodkowie: ${card.ancestors.join(' > ')}`);
  if (card.children.length) lines.push(childrenLine(card, limit));
  if (card.outgoing.length) lines.push('wskazuje:', ...card.outgoing.map((group) => groupLine(card, group)));
  if (card.incoming.length) lines.push('wskazywany przez:', ...card.incoming.map((group) => groupLine(card, group)));
  if (card.impactLines) lines.push(`wpływ przełącznika: ${card.impactLines} linii (bp impact . ${entity.id})`);
  return lines;
};
