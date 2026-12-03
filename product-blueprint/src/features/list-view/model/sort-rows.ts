import type { ListRow } from './list-rows';

export type ListSort = { column: number; dir: 'asc' | 'desc' };

const SORT_LOCALE = 'pl';

const compareCells = (left: string, right: string) => {
  if (!left || !right) return Number(!left) - Number(!right);
  return left.localeCompare(right, SORT_LOCALE, { numeric: true, sensitivity: 'base' });
};

export const sortRows = (rows: ListRow[], sort: ListSort | null): ListRow[] => {
  if (!sort) return rows;
  const direction = sort.dir === 'asc' ? 1 : -1;
  return [...rows].sort((left, right) => {
    const a = left.cells[sort.column] ?? '';
    const b = right.cells[sort.column] ?? '';
    if (!a || !b) return compareCells(a, b);
    return compareCells(a, b) * direction;
  });
};

export const nextSort = (current: ListSort | null, column: number): ListSort | null => {
  if (current?.column !== column) return { column, dir: 'asc' };
  return current.dir === 'asc' ? { column, dir: 'desc' } : null;
};
