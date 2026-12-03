import type { KeyboardEvent, MouseEvent } from 'react';
import { useActiveViewId, useBundle, useProjectActions } from '@entities/project';
import { useViewTabs } from '../hooks/use-view-tabs';
import { viewTypeOptions } from '../model/view-type-options';
import { AddViewMenu } from './add-view-menu';
import { NewViewDialog } from './new-view-dialog';
import { PackDialog } from './pack-dialog';
import { RenameViewDialog } from './rename-view-dialog';
import { TabMenu } from './tab-menu';
import '../view-tabs.css';

const RENAME_KEY = 'F2';
const MENU_KEY = 'ContextMenu';
const MENU_FUNCTION_KEY = 'F10';

export const ViewTabs = () => {
  const bundle = useBundle();
  const activeView = useActiveViewId();
  const { setActiveView } = useProjectActions();
  const tabs = useViewTabs();
  if (!bundle) return null;

  const { overlay } = tabs;
  const options = viewTypeOptions(bundle);
  const viewOf = (viewId: string) => bundle.views.find((view) => view.id === viewId);
  const menuView = overlay?.name === 'tab' ? viewOf(overlay.viewId) : undefined;
  const renamedView = overlay?.name === 'rename' ? viewOf(overlay.viewId) : undefined;
  const newOption = overlay?.name === 'new' ? options.find((option) => option.type === overlay.type) : undefined;

  const handleContextMenu = (viewId: string, event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    tabs.openTabMenu(viewId, event.currentTarget);
  };

  const handleKeyDown = (viewId: string, event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === RENAME_KEY) {
      event.preventDefault();
      tabs.startRename(viewId);
      return;
    }
    if (event.key !== MENU_KEY && !(event.key === MENU_FUNCTION_KEY && event.shiftKey)) return;
    event.preventDefault();
    tabs.openTabMenu(viewId, event.currentTarget);
  };

  return (
    <>
      {bundle.views.map((view) => (
        <button
          key={view.id}
          role="tab"
          data-tab={view.id}
          aria-selected={view.id === activeView}
          onClick={() => setActiveView(view.id)}
          onContextMenu={(event) => handleContextMenu(view.id, event)}
          onKeyDown={(event) => handleKeyDown(view.id, event)}
        >
          {view.name}
        </button>
      ))}
      <button
        ref={tabs.addButtonRef}
        type="button"
        className="bp-tab-add"
        aria-haspopup="menu"
        aria-expanded={overlay?.name === 'add'}
        aria-label="Add view"
        title="Add view"
        onClick={tabs.toggleAddMenu}
      >
        +
      </button>
      {overlay?.name === 'add' && (
        <AddViewMenu
          options={options}
          anchor={overlay.anchor}
          triggerRef={tabs.addButtonRef}
          onPick={tabs.startNewView}
          onPickPack={tabs.startPack}
          onClose={tabs.close}
          onReturnFocus={tabs.closeToAddButton}
        />
      )}
      {overlay?.name === 'tab' && menuView && (
        <TabMenu
          view={menuView}
          index={bundle.views.indexOf(menuView)}
          count={bundle.views.length}
          anchor={overlay.anchor}
          onRename={() => tabs.startRename(menuView.id)}
          onDuplicate={() => tabs.handleDuplicate(menuView.id)}
          onMove={(offset) => tabs.handleMove(menuView.id, offset)}
          onDelete={() => tabs.handleDelete(menuView.id)}
          onClose={tabs.close}
          onReturnFocus={tabs.closeToTab}
        />
      )}
      {newOption && <NewViewDialog option={newOption} onClose={tabs.close} />}
      {renamedView && <RenameViewDialog view={renamedView} onClose={tabs.close} />}
      {overlay?.name === 'pack' && <PackDialog onClose={tabs.closeToAddButton} />}
    </>
  );
};
