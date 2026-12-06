import { defAtPath, kindObjectDef, readPath, type LinkField } from '@core/data';
import { formatAddress, type ProjectIndex } from '@core/index';
import { render } from '@core/template';
import type { KanbanColumnDef, KanbanField, KanbanViewConfig } from '@core/views';
import { addressTitle } from '@features/details';
import { pageValue, type PageValueModel } from '@features/entity-page';
import type { ListRow } from '@features/list-view';

export type KanbanCardField = { key: string; value: PageValueModel };

export type KanbanCard = {
  key: string;
  kind: string;
  id: string;
  title: string;
  meta: string;
  fields: KanbanCardField[];
  state: string;
  column: string;
  addedBy: string | null;
  isLocked: boolean;
  links: LinkField[];
  stageColor: string | null;
  isStageDim: boolean;
};

export type KanbanColumn = KanbanColumnDef & { cards: KanbanCard[]; isNoStatus: boolean };

export const NO_STATUS_VALUE = '';

type BuildCardsParams = { rows: ListRow[]; config: KanbanViewConfig; index: ProjectIndex; overrides: Record<string, string> };

const columnOf = (row: ListRow, field: string, overrides: Record<string, string>) => {
  const override = overrides[row.key];
  if (override != null) return override;
  const value = readPath(row.data, field);
  return typeof value === 'string' ? value : NO_STATUS_VALUE;
};

const cardFields = (index: ProjectIndex, row: ListRow, paths: string[]): KanbanCardField[] => {
  const def = kindObjectDef(index.bundle, row.kind);
  return paths.flatMap((path) => {
    const value = pageValue(index, defAtPath(def, path), readPath(row.data, path));
    if (!value) return [];
    return [{ key: path, value: value.type === 'text' ? { type: 'tag' as const, text: value.text } : value }];
  });
};

const switchTitle = (index: ProjectIndex, id: string) => (index.switchKind ? addressTitle(index.bundle, index, formatAddress(index.switchKind, id)) : id);

export const buildCards = ({ rows, config, index, overrides }: BuildCardsParams): KanbanCard[] =>
  rows.map((row) => ({
    key: row.key,
    kind: row.kind,
    id: row.id,
    title: row.title,
    meta: config.card.meta ? render(config.card.meta, { bundle: index.bundle, scope: { value: row.data, def: kindObjectDef(index.bundle, row.kind) } }) : '',
    fields: cardFields(index, row, config.card.fields),
    state: config.field === config.common.state ? '' : row.state,
    column: columnOf(row, config.field, overrides),
    addedBy: row.addedBy ? switchTitle(index, row.addedBy) : null,
    isLocked: !row.entity || !!row.entity.origin || !!row.addedBy || !config.editable,
    links: row.links,
    stageColor: null,
    isStageDim: false,
  }));

export const groupColumns = (cards: KanbanCard[], field: KanbanField, noStatusLabel: string): KanbanColumn[] => {
  const byValue = new Map<string, KanbanCard[]>(field.columns.map((column) => [column.value, []]));
  const known = new Set(field.values);
  const loose: KanbanCard[] = [];
  for (const card of cards) {
    const target = byValue.get(card.column);
    if (target) target.push(card);
    else if (!known.has(card.column)) loose.push(card);
  }
  const columns = field.columns.map((column) => ({ ...column, cards: byValue.get(column.value) ?? [], isNoStatus: false }));
  return loose.length ? [{ value: NO_STATUS_VALUE, label: noStatusLabel, cards: loose, isNoStatus: true }, ...columns] : columns;
};

export const withStageMarks = (cards: KanbanCard[], members: ReadonlyMap<string, string> | null): KanbanCard[] =>
  members ? cards.map((card) => ({ ...card, stageColor: members.get(card.key) ?? null, isStageDim: !members.has(card.key) })) : cards;
