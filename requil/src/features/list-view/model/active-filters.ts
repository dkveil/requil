import type { ListViewState } from './list-view-state';

export const CLEARED_FILTERS: Pick<ListViewState, 'text' | 'kind' | 'state' | 'filters'> = { text: '', kind: '', state: '', filters: {} };

export const hasActiveFilters = (state: ListViewState) =>
  !!state.text.trim() || !!state.kind || !!state.state || Object.values(state.filters).some(Boolean);
