import { useCallback, useRef, useState } from 'react';
import type { StarterViewType } from '@core/model';
import { useProjectActions, useProjectStore } from '@entities/project';
import { anchorBelow, type MenuAnchor } from '@shared/components';

export type TabsOverlay =
  | { name: 'add'; anchor: MenuAnchor }
  | { name: 'tab'; viewId: string; anchor: MenuAnchor }
  | { name: 'new'; type: StarterViewType }
  | { name: 'rename'; viewId: string }
  | null;

const reportError = (error: unknown) => useProjectStore.setState({ saveError: error instanceof Error ? error.message : String(error) });

const focusIfConnected = (element: HTMLElement | null) => {
  if (element?.isConnected) element.focus();
};

export const useViewTabs = () => {
  const { duplicateView, deleteView, moveView } = useProjectActions();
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

  const openTabMenu = (viewId: string, tab: HTMLElement) => {
    lastTabRef.current = tab;
    setOverlay({ name: 'tab', viewId, anchor: anchorBelow(tab) });
  };

  const run = (action: Promise<unknown>) => {
    close();
    action.catch(reportError);
  };

  return {
    overlay,
    addButtonRef,
    close,
    closeToAddButton,
    closeToTab,
    toggleAddMenu,
    openTabMenu,
    startNewView: (type: StarterViewType) => setOverlay({ name: 'new', type }),
    startRename: (viewId: string) => setOverlay({ name: 'rename', viewId }),
    handleDuplicate: (viewId: string) => run(duplicateView(viewId)),
    handleDelete: (viewId: string) => run(deleteView(viewId)),
    handleMove: (viewId: string, offset: number) => run(moveView(viewId, offset)),
  };
};
