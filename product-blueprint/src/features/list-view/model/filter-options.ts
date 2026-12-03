import type { Bundle, FieldDef } from '@core/model';
import type { ListViewConfig } from '@core/views';
import { displayValue, type DisplayContext } from './display-value';
import { fieldDef, type ListRow } from './list-rows';

export type FilterOption = { value: string; label: string };

const singleDef = (def: FieldDef | undefined) => (def?.type === 'list' ? def.of : def);

export const filterOptions = (bundle: Bundle, config: ListViewConfig, rows: ListRow[], index: number): FilterOption[] => {
  const filter = config.filters[index];
  if (!filter) return [];
  const context: DisplayContext = { bundle, title: config.title };
  const options = new Map<string, string>();
  for (const row of rows) {
    for (const value of row.filterValues[index] ?? []) {
      if (options.has(value)) continue;
      options.set(value, displayValue(context, singleDef(fieldDef(bundle, row.kind, filter.field)), value) || value);
    }
  }
  return [...options].map(([value, label]) => ({ value, label }));
};
