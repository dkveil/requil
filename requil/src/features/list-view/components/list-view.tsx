import type { ViewProps } from '@core/model';
import { useListView } from '../hooks/use-list-view';
import { CLEARED_FILTERS, hasActiveFilters } from '../model/active-filters';
import { ListDetails } from './list-details';
import { ListTable } from './list-table';
import { ListToolbar } from './list-toolbar';
import '../list-view.css';

const SHELL_GUTTER_PX = 16;
const SWITCH_PANEL_OFFSET_PX = 292;

export const ListView = ({ view }: ViewProps) => {
  const { bundle, parsed, state, rows, visibleRows, selectedRow, stageMembers, sort, update, selectSibling, siblings, isPanelShifted, openPage } = useListView(view);
  if (!parsed.config || !bundle) {
    return (
      <section className="bp-shell-message">
        <h2>{view.name}</h2>
        <p>Invalid list view configuration: {parsed.error}</p>
      </section>
    );
  }
  const { config } = parsed;
  return (
    <section className="bp-list-view" data-view={view.id} style={{ right: isPanelShifted ? SWITCH_PANEL_OFFSET_PX : SHELL_GUTTER_PX }}>
      <div className="bp-list-main">
        <ListToolbar viewId={view.id} bundle={bundle} config={config} rows={rows} state={state} visibleCount={visibleRows.length} onChange={update} />
        <ListTable
          config={config}
          rows={visibleRows}
          stageMembers={stageMembers}
          sort={sort}
          selectedKey={state.selected}
          hasFilters={hasActiveFilters(state)}
          onSort={(next) => update({ sort: next })}
          onSelect={(selected) => update({ selected })}
          onOpenPage={(row) => openPage({ kind: row.kind, id: row.id })}
          onClearFilters={() => update(CLEARED_FILTERS)}
        />
      </div>
      {selectedRow ? (
        <ListDetails
          key={selectedRow.key}
          bundle={bundle}
          config={config}
          row={selectedRow}
          siblings={siblings}
          onStep={selectSibling}
          onClose={() => update({ selected: '' })}
        />
      ) : (
        <aside className="bp-list-details bp-list-placeholder" style={{ width: config.detailsWidth }}>
          <p>{config.labels.pick}</p>
        </aside>
      )}
    </section>
  );
};
