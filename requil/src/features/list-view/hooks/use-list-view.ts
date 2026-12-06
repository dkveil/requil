import { useEffect, useMemo } from 'react';
import { entityKey } from '@core/data';
import type { ViewDef } from '@core/model';
import { useBundle, usePendingFocus, useProjectActions, useShellUi, useSwitchEngine, useSwitchState, useViewState } from '@entities/project';
import { flashElement } from '@shared/components';
import { parseListViewConfig } from '@core/views';
import { filterRows } from '../model/filter-rows';
import { listRowDomId } from '../model/list-row-dom-id';
import { buildRows } from '../model/list-rows';
import { EMPTY_LIST_VIEW_STATE, parseListViewState, type ListViewState } from '../model/list-view-state';
import { sortRows } from '../model/sort-rows';
import { useRowKeys } from './use-row-keys';
import { useRowStageMembers } from './use-row-stage-members';

const revealRow = (kind: string, id: string) =>
  requestAnimationFrame(() => {
    const element = document.getElementById(listRowDomId(kind, id));
    if (!element) return;
    element.scrollIntoView({ block: 'center' });
    flashElement(element);
  });

export const useListView = (view: ViewDef) => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const ui = useShellUi();
  const saved = useViewState(view.id);
  const focus = usePendingFocus(view.id);
  const { setViewState, consumeFocus, openPage } = useProjectActions();
  const parsed = useMemo(() => parseListViewConfig(view), [view]);
  const state = useMemo(() => parseListViewState(saved), [saved]);
  const { config } = parsed;

  const rows = useMemo(
    () => (bundle && engine && config ? buildRows({ bundle, engine, switchState, config }) : []),
    [bundle, engine, switchState, config],
  );

  const sort = state.sort ?? config?.sort ?? null;
  const visibleRows = useMemo(() => (config ? sortRows(filterRows(rows, config, state), sort) : []), [rows, config, state, sort]);
  const selectedRow = rows.find((row) => row.key === state.selected) ?? null;
  const stageMembers = useRowStageMembers(rows);

  const update = (patch: Partial<ListViewState>) => setViewState(view.id, patch);

  const selectSibling = (step: number) => {
    if (!visibleRows.length) return;
    const current = visibleRows.findIndex((row) => row.key === state.selected);
    const target = current < 0 ? visibleRows[step > 0 ? 0 : visibleRows.length - 1] : visibleRows[current + step];
    if (!target) return;
    setViewState(view.id, { selected: target.key });
    requestAnimationFrame(() => document.getElementById(listRowDomId(target.kind, target.id))?.scrollIntoView({ block: 'nearest' }));
  };

  useRowKeys(selectSibling);

  const selectedIndex = visibleRows.findIndex((row) => row.key === state.selected);
  const siblings = { hasPrevious: selectedIndex > 0, hasNext: selectedIndex >= 0 && selectedIndex < visibleRows.length - 1 };

  useEffect(() => {
    if (!focus) return;
    consumeFocus(focus.seq);
    const key = entityKey(focus.kind, focus.id);
    if (!rows.some((row) => row.key === key)) return;
    setViewState(view.id, { ...EMPTY_LIST_VIEW_STATE, sort: state.sort, selected: key });
    revealRow(focus.kind, focus.id);
  }, [focus, consumeFocus, rows, setViewState, view.id, state.sort]);

  const isPanelShifted = !!engine?.enabled && ui.panelOpen && !bundle?.concepts.length;

  return { bundle, parsed, state, rows, visibleRows, selectedRow, stageMembers, sort, update, selectSibling, siblings, isPanelShifted, openPage };
};
