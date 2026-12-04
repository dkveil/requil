import { useEffect } from 'react';
import { entityKey } from '@core/data';
import type { KanbanViewConfig } from '@core/views';
import { usePendingFocus, useProjectActions, useProjectStore } from '@entities/project';
import { openWikiTarget, showDetails } from '@features/details';
import { requestEntityCreate } from '@features/entity-lifecycle';
import { EMPTY_LIST_VIEW_STATE, type ListRow, type ListViewState } from '@features/list-view';
import { flashElement } from '@shared/components';
import { kanbanCardDomId } from '../model/kanban-card-dom-id';
import { NO_STATUS_VALUE, type KanbanCard, type KanbanColumn } from '../model/kanban-cards';

type UseKanbanActionsParams = {
  viewId: string;
  config: KanbanViewConfig | null;
  rows: ListRow[];
  sort: ListViewState['sort'];
  update: (patch: Partial<ListViewState>) => void;
};

const revealCard = (kind: string, id: string) =>
  requestAnimationFrame(() => {
    const element = document.getElementById(kanbanCardDomId(kind, id));
    if (!element) return;
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    flashElement(element);
  });

export const useKanbanActions = ({ viewId, config, rows, sort, update }: UseKanbanActionsParams) => {
  const { openPage, consumeFocus, setViewState } = useProjectActions();
  const focus = usePendingFocus(viewId);

  const select = (card: KanbanCard) => {
    update({ selected: card.key });
    showDetails({ kind: card.kind, id: card.id });
  };

  const open = (card: KanbanCard) => {
    update({ selected: card.key });
    openPage({ kind: card.kind, id: card.id });
  };

  const openTarget = (kind: string, id: string) =>
    openWikiTarget(kind, id, (targetKind, targetId) => {
      if (useProjectStore.getState().bundle?.kinds[targetKind]) openPage({ kind: targetKind, id: targetId });
    });

  const createIn = (column: KanbanColumn) => {
    if (!config) return;
    const preset = column.value === NO_STATUS_VALUE ? {} : { [config.field]: column.value };
    requestEntityCreate({ kind: config.kind, preset, viewId, openAs: 'select', stateKey: config.common.state });
  };

  useEffect(() => {
    if (!focus) return;
    consumeFocus(focus.seq);
    const key = entityKey(focus.kind, focus.id);
    if (!rows.some((row) => row.key === key)) return;
    setViewState(viewId, { ...EMPTY_LIST_VIEW_STATE, sort, selected: key });
    showDetails({ kind: focus.kind, id: focus.id });
    revealCard(focus.kind, focus.id);
  }, [focus, consumeFocus, rows, setViewState, viewId, sort]);

  return { select, open, openTarget, createIn };
};
