import { COMMON_STATES, type Bundle } from '@core/model';
import type { ListViewConfig } from '@core/views';
import { NewEntityButton } from '@features/entity-lifecycle';
import { CLEAR_FILTERS_LABEL } from '../list-view.constants';
import { CLEARED_FILTERS, hasActiveFilters } from '../model/active-filters';
import { filterOptions } from '../model/filter-options';
import { NO_STATE_VALUE } from '../model/filter-rows';
import type { ListRow } from '../model/list-rows';
import type { ListViewState } from '../model/list-view-state';
import { ListSelect } from './list-select';

type ListToolbarProps = {
  viewId: string;
  bundle: Bundle;
  config: ListViewConfig;
  rows: ListRow[];
  state: ListViewState;
  visibleCount: number;
  onChange: (patch: Partial<ListViewState>) => void;
};

export const ListToolbar = ({ viewId, bundle, config, rows, state, visibleCount, onChange }: ListToolbarProps) => {
  const { labels } = config;
  const kindOptions = config.kinds.map((kind) => ({ value: kind, label: bundle.kinds[kind]?.plural ?? bundle.kinds[kind]?.name ?? kind }));
  const stateOptions = [...COMMON_STATES.map((value) => ({ value, label: value })), { value: NO_STATE_VALUE, label: labels.none }];
  return (
    <div className="bp-list-toolbar" role="search">
      <input
        className="bp-list-search"
        type="search"
        value={state.text}
        placeholder={labels.search}
        aria-label={labels.search}
        onChange={(event) => onChange({ text: event.target.value })}
      />
      {config.kinds.length > 1 && (
        <ListSelect label={labels.kind} allLabel={labels.all} value={state.kind} options={kindOptions} onChange={(kind) => onChange({ kind })} />
      )}
      {config.stateFilter && (
        <ListSelect label={labels.state} allLabel={labels.all} value={state.state} options={stateOptions} onChange={(value) => onChange({ state: value })} />
      )}
      {config.filters.map((filter, index) => (
        <ListSelect
          key={filter.field}
          label={filter.label}
          allLabel={labels.all}
          value={state.filters[filter.field] ?? ''}
          options={filterOptions(bundle, config, rows, index)}
          onChange={(value) => onChange({ filters: { ...state.filters, [filter.field]: value } })}
        />
      ))}
      {hasActiveFilters(state) && (
        <button type="button" className="bp-list-clear" onClick={() => onChange(CLEARED_FILTERS)}>
          {CLEAR_FILTERS_LABEL}
        </button>
      )}
      <span className="bp-list-count">
        {visibleCount} / {rows.length} {labels.count}
      </span>
      {config.editable && <NewEntityButton kinds={config.kinds} viewId={viewId} stateKey={config.common.state} />}
    </div>
  );
};
