import type { KeyboardEvent, MouseEvent } from 'react';
import { isMenuKey, isOpenListKey, isRenameKey } from '../model/tab-keys';
import type { ViewTabsApi } from './use-view-tabs';

export const useTabHandlers = (tabs: ViewTabsApi) => {
  const handleViewContextMenu = (viewId: string, event: MouseEvent<HTMLButtonElement>, returnTo?: HTMLElement) => {
    event.preventDefault();
    tabs.openTabMenu(viewId, event.currentTarget, returnTo);
  };

  const handleViewKeyDown = (viewId: string, event: KeyboardEvent<HTMLButtonElement>, returnTo?: HTMLElement) => {
    if (isRenameKey(event)) {
      event.preventDefault();
      tabs.startRename(viewId);
      return;
    }
    if (!isMenuKey(event)) return;
    event.preventDefault();
    tabs.openTabMenu(viewId, event.currentTarget, returnTo);
  };

  const handleGroupContextMenu = (group: string, event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    tabs.openGroupMenu(group, event.currentTarget);
  };

  const handleGroupKeyDown = (group: string, event: KeyboardEvent<HTMLButtonElement>) => {
    if (isMenuKey(event)) {
      event.preventDefault();
      tabs.openGroupMenu(group, event.currentTarget);
      return;
    }
    if (isRenameKey(event)) {
      event.preventDefault();
      tabs.startRenameGroup(group);
      return;
    }
    if (!isOpenListKey(event)) return;
    event.preventDefault();
    tabs.toggleGroup(group, event.currentTarget);
  };

  return { handleViewContextMenu, handleViewKeyDown, handleGroupContextMenu, handleGroupKeyDown };
};

export type TabHandlers = ReturnType<typeof useTabHandlers>;
