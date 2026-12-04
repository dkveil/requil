import { entityDataOf, fieldTexts, listEntities, matchesWhere, parseWhere, queryKinds, unknownWhereFields, type ListedEntity, type ProjectIndex } from '@core/index';

import { flagString, flagValues, type ParsedArgs } from '../parse-args';
import { openQuery, reportError } from '../query-context';
import { printList } from '../query-output';

type ListedRow = ListedEntity & { fields?: Record<string, string[]> };

const splitNames = (value: string | null) =>
  (value ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);

const dataOf = (index: ProjectIndex, address: string) => {
  const entity = index.byAddress.get(address);
  return entity && !entity.owner ? entityDataOf(index.bundle, entity.kind, entity.id) : null;
};

const listKinds = (index: ProjectIndex, kinds: string[], names: string[]) => {
  const rows: ListedEntity[] = [];
  for (const name of names) {
    const result = listEntities(index, kinds, name);
    if (result.error != null) return { rows: null, error: result.error };
    rows.push(...result.entities);
  }
  return { rows, error: null };
};

const fieldCells = (row: ListedRow, fields: string[]) => fields.map((field) => (row.fields?.[field] ?? []).join(',') || '-');

export const runList = (parsed: ParsedArgs) => {
  const { indexed, target, paging } = openQuery(parsed, 'list <dir> <kind[,kind...]> [--where field=value ...] [--fields a,b]');
  const { index } = indexed;
  const names = splitNames(target);
  const listed = listKinds(index, queryKinds(indexed.bundle), names);
  if (listed.error != null) return reportError(listed.error, paging);
  const where = parseWhere(flagValues(parsed, 'where'));
  if (where.error != null) return reportError(where.error, paging);
  const fields = splitNames(flagString(parsed, 'fields'));
  const unknown = unknownWhereFields(indexed.bundle, names, [...where.conditions.map((condition) => condition.path), ...fields]);
  if (unknown.length) return reportError(`Unknown field ${unknown.join(', ')} for kind ${names.join(', ')}.`, paging);
  const rows: ListedRow[] = listed.rows
    .filter((row) => matchesWhere(dataOf(index, row.address), where.conditions))
    .map((row) => {
      if (!fields.length) return row;
      const data = dataOf(index, row.address);
      return { ...row, fields: Object.fromEntries(fields.map((field) => [field, data ? fieldTexts(data, field) : []])) };
    });
  const format = fields.length ? (row: ListedRow) => [row.address, ...fieldCells(row, fields), row.summary].join('\t') : (row: ListedRow) => `${row.address}\t${row.summary}`;
  printList({ items: rows, paging, format });
  return 0;
};
