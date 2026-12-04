import { childDef, isRecord, kindObjectDef, readStringList } from '@core/data';
import type { Bundle, FieldDef } from '@core/model';

import { ALIASES_KEY } from '../collect-mentions';
import type { IndexNode, ProjectIndex } from '../index.types';
import { listKeyOf } from '../natural-key';
import { NOTES_PATH } from '../prose';
import { joinPath } from '../walk-data';
import { foldText } from './fold-text';
import { matchesKind } from './query-kinds';

export type FindHit = { address: string; summary: string; where: string };

type RankedHit = FindHit & { rank: number; incoming: number; order: number };

const ID_EXACT = 0;
const ID_PREFIX = 1;
const ID_CONTAINS = 2;
const ALIAS_MATCH = 3;
const SUMMARY_MATCH = 4;
const FIELD_MATCH = 5;
const VALUE_PATH = '(value)';

const objectDefOf = (bundle: Bundle, def: FieldDef | undefined) => (def?.type === 'embed' ? kindObjectDef(bundle, def.kind) : def);

const findInValue = (bundle: Bundle, value: unknown, def: FieldDef | undefined, wanted: string, path: string): string | null => {
  if (typeof value === 'string') return foldText(value).includes(wanted) ? path || VALUE_PATH : null;
  const shape = objectDefOf(bundle, def);
  if (Array.isArray(value)) {
    const itemShape = shape?.type === 'list' ? shape.of : undefined;
    const keyOf = itemShape ? listKeyOf(bundle, itemShape, value) : () => null;
    for (const [index, item] of value.entries()) {
      const found = findInValue(bundle, item, itemShape, wanted, joinPath(path, keyOf(item, index) ?? String(index)));
      if (found) return found;
    }
    return null;
  }
  if (!isRecord(value)) return null;
  for (const [key, item] of Object.entries(value)) {
    const found = findInValue(bundle, item, childDef(shape, key), wanted, joinPath(path, key));
    if (found) return found;
  }
  return null;
};

const matchNode = (bundle: Bundle, node: IndexNode, summary: string, wanted: string): { rank: number; where: string } | null => {
  const id = foldText(node.id);
  if (id === wanted) return { rank: ID_EXACT, where: 'id' };
  if (id.startsWith(wanted)) return { rank: ID_PREFIX, where: 'id' };
  if (id.includes(wanted)) return { rank: ID_CONTAINS, where: 'id' };
  if (readStringList(node.data, ALIASES_KEY).some((alias) => foldText(alias).includes(wanted))) return { rank: ALIAS_MATCH, where: ALIASES_KEY };
  if (foldText(summary).includes(wanted)) return { rank: SUMMARY_MATCH, where: 'summary' };
  const field = findInValue(bundle, node.data, kindObjectDef(bundle, node.kind), wanted, '') ?? (node.notes && foldText(node.notes).includes(wanted) ? NOTES_PATH : null);
  return field ? { rank: FIELD_MATCH, where: field } : null;
};

export const findEntities = (index: ProjectIndex, text: string, kind?: string | null): FindHit[] => {
  const wanted = foldText(text.trim());
  if (!wanted) return [];
  const hits: RankedHit[] = [];
  const seen = new Set<string>();
  index.nodes.forEach((node, order) => {
    if ((kind && !matchesKind(index.bundle, node.kind, kind)) || seen.has(node.address)) return;
    const entity = index.byAddress.get(node.address);
    const match = matchNode(index.bundle, node, entity?.summary ?? '', wanted);
    if (!match) return;
    seen.add(node.address);
    const incoming = (index.incoming.get(node.address) ?? []).length;
    hits.push({ address: node.address, summary: entity?.summary ?? '', where: match.where, rank: match.rank, incoming, order });
  });
  return hits
    .sort((left, right) => left.rank - right.rank || right.incoming - left.incoming || left.order - right.order)
    .map(({ address, summary, where }) => ({ address, summary, where }));
};
