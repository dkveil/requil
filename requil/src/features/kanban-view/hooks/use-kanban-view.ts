import { useMemo } from 'react';
import type { ViewDef } from '@core/model';
import { parseKanbanViewConfig, resolveKanbanField } from '@core/views';
import { useBundle, useProjectActions, useProjectIndex, useShellUi, useSwitchEngine, useSwitchState, useViewState } from '@entities/project';
import { buildRows, filterRows, parseListViewState, useRowStageMembers, type ListViewState } from '@features/list-view';
import { buildCards, groupColumns, withStageMarks } from '../model/kanban-cards';
import { kanbanListConfig } from '../model/kanban-list-config';
import { useKanbanMoves } from './use-kanban-moves';

export const useKanbanView = (view: ViewDef) => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const index = useProjectIndex();
  const ui = useShellUi();
  const saved = useViewState(view.id);
  const { setViewState } = useProjectActions();
  const parsed = useMemo(() => parseKanbanViewConfig(view), [view]);
  const { config } = parsed;
  const field = useMemo(() => (config && bundle ? resolveKanbanField(config, bundle) : null), [config, bundle]);
  const listConfig = useMemo(() => (config ? kanbanListConfig(config) : null), [config]);
  const state = useMemo(() => parseListViewState(saved), [saved]);
  const moves = useKanbanMoves(config?.field ?? '');

  const rows = useMemo(
    () => (bundle && engine && listConfig ? buildRows({ bundle, engine, switchState, config: listConfig }) : []),
    [bundle, engine, switchState, listConfig],
  );
  const visibleRows = useMemo(() => (listConfig ? filterRows(rows, listConfig, state) : []), [rows, listConfig, state]);
  const stageMembers = useRowStageMembers(visibleRows);
  const cards = useMemo(
    () => (config && index ? withStageMarks(buildCards({ rows: visibleRows, config, index, overrides: moves.overrides }), stageMembers) : []),
    [config, index, visibleRows, moves.overrides, stageMembers],
  );
  const columns = useMemo(() => (config && field && typeof field !== 'string' ? groupColumns(cards, field, config.labels.noStatus) : []), [config, field, cards]);

  const update = (patch: Partial<ListViewState>) => setViewState(view.id, patch);

  return {
    bundle,
    config,
    error: parsed.error ?? (typeof field === 'string' ? field : null),
    field: field && typeof field !== 'string' ? field : null,
    listConfig,
    state,
    rows,
    visibleCount: visibleRows.length,
    cards,
    columns,
    moves,
    update,
    isPanelShifted: !!engine?.enabled && ui.panelOpen && !bundle?.concepts.length,
  };
};
