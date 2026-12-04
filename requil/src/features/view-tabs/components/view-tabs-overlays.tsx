import type { Bundle } from '@core/model';
import { buildViewTabs, tabGroupNames, tabGroupOf } from '@core/views';
import { useProjectActions } from '@entities/project';
import type { TabHandlers } from '../hooks/use-tab-handlers';
import type { ViewTabsApi } from '../hooks/use-view-tabs';
import { viewTypeOptions } from '../model/view-type-options';
import { AddViewMenu } from './add-view-menu';
import { GroupMenu } from './group-menu';
import { GroupTabMenu } from './group-tab-menu';
import { NewViewDialog } from './new-view-dialog';
import { PackDialog } from './pack-dialog';
import { RenameViewDialog } from './rename-view-dialog';
import { TabGroupDialog } from './tab-group-dialog';
import { TabMenu } from './tab-menu';

type ViewTabsOverlaysProps = { bundle: Bundle; activeView: string; tabs: ViewTabsApi; handlers: TabHandlers };

export const ViewTabsOverlays = ({ bundle, activeView, tabs, handlers }: ViewTabsOverlaysProps) => {
  const { setViewTabGroup, changeTabGroup } = useProjectActions();
  const { overlay } = tabs;
  const options = viewTypeOptions(bundle);
  const viewOf = (viewId: string) => bundle.views.find((view) => view.id === viewId);
  const menuView = overlay?.name === 'tab' ? viewOf(overlay.viewId) : undefined;
  const renamedView = overlay?.name === 'rename' ? viewOf(overlay.viewId) : undefined;
  const groupedView = overlay?.name === 'new-group' ? viewOf(overlay.viewId) : undefined;
  const newOption = overlay?.name === 'new' ? options.find((option) => option.type === overlay.type) : undefined;
  const openGroup = overlay?.name === 'group' ? buildViewTabs(bundle.views).find((tab) => tab.kind === 'group' && tab.name === overlay.group) : undefined;

  return (
    <>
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
      {overlay?.name === 'group' && openGroup?.kind === 'group' && (
        <GroupMenu
          name={openGroup.name}
          views={openGroup.views}
          activeViewId={activeView}
          anchor={overlay.anchor}
          triggerRef={tabs.lastTabRef}
          onPick={tabs.pickView}
          onContextMenu={(viewId, event) => handlers.handleViewContextMenu(viewId, event, tabs.lastTabRef.current ?? undefined)}
          onKeyDown={(viewId, event) => handlers.handleViewKeyDown(viewId, event, tabs.lastTabRef.current ?? undefined)}
          onClose={tabs.close}
          onReturnFocus={tabs.closeToTab}
        />
      )}
      {overlay?.name === 'group-menu' && (
        <GroupTabMenu
          name={overlay.group}
          anchor={overlay.anchor}
          onRename={() => tabs.startRenameGroup(overlay.group)}
          onUngroup={() => tabs.handleUngroup(overlay.group)}
          onClose={tabs.close}
          onReturnFocus={tabs.closeToTab}
        />
      )}
      {overlay?.name === 'tab' && menuView && (
        <TabMenu
          view={menuView}
          index={bundle.views.indexOf(menuView)}
          count={bundle.views.length}
          groups={tabGroupNames(bundle.views)}
          currentGroup={tabGroupOf(menuView)}
          anchor={overlay.anchor}
          onRename={() => tabs.startRename(menuView.id)}
          onMoveToGroup={(group) => tabs.handleMoveToGroup(menuView.id, group)}
          onNewGroup={() => tabs.startNewGroup(menuView.id)}
          onDuplicate={() => tabs.handleDuplicate(menuView.id)}
          onMove={(offset) => tabs.handleMove(menuView.id, offset)}
          onDelete={() => tabs.handleDelete(menuView.id)}
          onClose={tabs.close}
          onReturnFocus={tabs.closeToTab}
        />
      )}
      {newOption && <NewViewDialog option={newOption} onClose={tabs.close} />}
      {renamedView && <RenameViewDialog view={renamedView} onClose={tabs.close} />}
      {groupedView && <TabGroupDialog mode="new" viewName={groupedView.name} onSubmit={(name) => setViewTabGroup(groupedView.id, name)} onClose={tabs.closeToTab} />}
      {overlay?.name === 'rename-group' && (
        <TabGroupDialog mode="rename" group={overlay.group} onSubmit={(name) => changeTabGroup(overlay.group, name)} onClose={tabs.closeToTab} />
      )}
      {overlay?.name === 'pack' && <PackDialog onClose={tabs.closeToAddButton} />}
    </>
  );
};
