import type { ListViewConfig } from '@core/views';
import type { ListRow } from './list-rows';
import type { ListViewState } from './list-view-state';

export const NO_STATE_VALUE = '-';

const matchesState = (row: ListRow, state: string) => !state || (state === NO_STATE_VALUE ? !row.state : row.state === state);

const matchesFilters = (row: ListRow, config: ListViewConfig, filters: Record<string, string>) =>
  config.filters.every((filter, index) => {
    const wanted = filters[filter.field];
    return !wanted || (row.filterValues[index] ?? []).includes(wanted);
  });

const matchesText = (row: ListRow, text: string) => {
  const words = text.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return words.every((word) => row.search.includes(word));
};

export const filterRows = (rows: ListRow[], config: ListViewConfig, state: ListViewState): ListRow[] =>
  rows.filter(
    (row) => (!state.kind || row.kind === state.kind) && matchesState(row, state.state) && matchesFilters(row, config, state.filters) && matchesText(row, state.text),
  );
