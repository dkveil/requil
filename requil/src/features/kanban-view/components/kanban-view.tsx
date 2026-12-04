import type { ViewProps } from '@core/model';
import { ListToolbar } from '@features/list-view';
import { useKanbanActions } from '../hooks/use-kanban-actions';
import { useKanbanView } from '../hooks/use-kanban-view';
import { KanbanBoard } from './kanban-board';
import '../kanban-view.css';

const SHELL_GUTTER_PX = 16;
const SWITCH_PANEL_OFFSET_PX = 292;

export const KanbanView = ({ view }: ViewProps) => {
  const board = useKanbanView(view);
  const { bundle, config, field, listConfig, state, rows, columns, cards, moves, update } = board;
  const actions = useKanbanActions({ viewId: view.id, config, rows, sort: state.sort, update });
  if (!bundle || !config || !field || !listConfig) {
    return (
      <section className="bp-shell-message" role="alert">
        <h2>{view.name}</h2>
        <p>Invalid status board configuration: {board.error}</p>
      </section>
    );
  }
  return (
    <section className="bp-kanban-view" data-view={view.id} data-kind={config.kind} style={{ right: board.isPanelShifted ? SWITCH_PANEL_OFFSET_PX : SHELL_GUTTER_PX }}>
      <div className="bp-kanban-bar">
        <ListToolbar viewId={view.id} bundle={bundle} config={listConfig} rows={rows} state={state} visibleCount={board.visibleCount} onChange={update} />
      </div>
      {moves.error && (
        <p className="bp-kanban-error" role="alert">
          <span>{moves.error}</span>
          <button type="button" aria-label="Dismiss" onClick={moves.dismissError}>
            ×
          </button>
        </p>
      )}
      <KanbanBoard
        config={config}
        field={field}
        kindName={bundle.kinds[config.kind]?.name ?? config.kind}
        columns={columns}
        cards={cards}
        selectedKey={state.selected}
        onSelect={actions.select}
        onOpen={actions.open}
        onOpenTarget={actions.openTarget}
        onMove={(card, value) => void moves.move(card, value)}
        onCreate={actions.createIn}
      />
    </section>
  );
};
