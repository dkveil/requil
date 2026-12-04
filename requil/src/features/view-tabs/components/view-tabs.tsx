import { useActiveViewId, useBundle, useProjectActions } from '@entities/project';
import { buildViewTabs } from '@core/views';
import { useTabHandlers } from '../hooks/use-tab-handlers';
import { useViewTabs } from '../hooks/use-view-tabs';
import { GroupTabButton } from './group-tab-button';
import { ViewTabButton } from './view-tab-button';
import { ViewTabsOverlays } from './view-tabs-overlays';
import '../view-tabs.css';

export const ViewTabs = () => {
  const bundle = useBundle();
  const activeView = useActiveViewId();
  const { setActiveView } = useProjectActions();
  const tabs = useViewTabs();
  const handlers = useTabHandlers(tabs);
  if (!bundle) return null;

  const { overlay } = tabs;
  return (
    <>
      {buildViewTabs(bundle.views).map((tab) =>
        tab.kind === 'view' ? (
          <ViewTabButton
            key={tab.view.id}
            view={tab.view}
            isActive={tab.view.id === activeView}
            onPick={() => setActiveView(tab.view.id)}
            onContextMenu={(event) => handlers.handleViewContextMenu(tab.view.id, event)}
            onKeyDown={(event) => handlers.handleViewKeyDown(tab.view.id, event)}
          />
        ) : (
          <GroupTabButton
            key={`group:${tab.name}`}
            name={tab.name}
            activeView={tab.views.find((view) => view.id === activeView) ?? null}
            isOpen={overlay?.name === 'group' && overlay.group === tab.name}
            onToggle={(event) => tabs.toggleGroup(tab.name, event.currentTarget)}
            onContextMenu={(event) => handlers.handleGroupContextMenu(tab.name, event)}
            onKeyDown={(event) => handlers.handleGroupKeyDown(tab.name, event)}
          />
        ),
      )}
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
      <ViewTabsOverlays bundle={bundle} activeView={activeView} tabs={tabs} handlers={handlers} />
    </>
  );
};
