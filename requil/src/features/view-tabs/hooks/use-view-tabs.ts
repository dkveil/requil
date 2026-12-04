import { useCallback, useRef, useState } from 'react';
import type { StarterViewType } from '@core/model';
import { reportSaveError, useProjectActions } from '@entities/project';
import { anchorBelow, type MenuAnchor } from '@shared/components';
import { focusIfConnected } from '@shared/lib/overlay';

export type TabsOverlay =
  | { name: 'add'; anchor: MenuAnchor }
  | { name: 'tab'; viewId: string; anchor: MenuAnchor }
  | { name: 'group'; group: string; anchor: MenuAnchor }
  | { name: 'group-menu'; group: string; anchor: MenuAnchor }
  | { name: 'new'; type: StarterViewType }
  | { name: 'rename'; viewId: string }
  | { name: 'new-group'; viewId: string }
  | { name: 'rename-group'; group: string }
  | { name: 'pack' }
  | null;

export const useViewTabs = () => {
  const { duplicateView, deleteView, moveView, setActiveView, setViewTabGroup, changeTabGroup } = useProjectActions();
  const [overlay, setOverlay] = useState<TabsOverlay>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const lastTabRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => setOverlay(null), []);

  const closeToAddButton = useCallback(() => {
    setOverlay(null);
    focusIfConnected(addButtonRef.current);
  }, []);

  const closeToTab = useCallback(() => {
    setOverlay(null);
    focusIfConnected(lastTabRef.current);
  }, []);

  const toggleAddMenu = () =>
    setOverlay((current) => (current?.name === 'add' || !addButtonRef.current ? null : { name: 'add', anchor: anchorBelow(addButtonRef.current) }));

  const openTabMenu = (viewId: string, anchor: HTMLElement, returnTo: HTMLElement = anchor) => {
    lastTabRef.current = returnTo;
    setOverlay({ name: 'tab', viewId, anchor: anchorBelow(anchor) });
  };

  const toggleGroup = (group: string, tab: HTMLElement) => {
    lastTabRef.current = tab;
    setOverlay((current) => (current?.name === 'group' && current.group === group ? null : { name: 'group', group, anchor: anchorBelow(tab) }));
  };

  const openGroupMenu = (group: string, tab: HTMLElement) => {
    lastTabRef.current = tab;
    setOverlay({ name: 'group-menu', group, anchor: anchorBelow(tab) });
  };

  const run = (action: Promise<unknown>) => {
    close();
    action.catch(reportSaveError);
  };

  const pickView = (viewId: string) => {
    closeToTab();
    setActiveView(viewId);
  };

  return {
    overlay,
    addButtonRef,
    lastTabRef,
    close,
    closeToAddButton,
    closeToTab,
    toggleAddMenu,
    openTabMenu,
    toggleGroup,
    openGroupMenu,
    pickView,
    startNewView: (type: StarterViewType) => setOverlay({ name: 'new', type }),
    startRename: (viewId: string) => setOverlay({ name: 'rename', viewId }),
    startNewGroup: (viewId: string) => setOverlay({ name: 'new-group', viewId }),
    startRenameGroup: (group: string) => setOverlay({ name: 'rename-group', group }),
    startPack: () => setOverlay({ name: 'pack' }),
    handleDuplicate: (viewId: string) => run(duplicateView(viewId)),
    handleDelete: (viewId: string) => run(deleteView(viewId)),
    handleMove: (viewId: string, offset: number) => run(moveView(viewId, offset)),
    handleMoveToGroup: (viewId: string, group: string | null) => run(setViewTabGroup(viewId, group)),
    handleUngroup: (group: string) => run(changeTabGroup(group, null)),
  };
};

export type ViewTabsApi = ReturnType<typeof useViewTabs>;
