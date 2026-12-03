import { useActiveViewId, useBundle, useProjectActions } from '@entities/project';
import { ProjectSwitcher } from '@features/project-switcher';

type ShellTabsProps = { onShowFindings: () => void };

export const ShellTabs = ({ onShowFindings }: ShellTabsProps) => {
  const bundle = useBundle();
  const activeView = useActiveViewId();
  const { setActiveView } = useProjectActions();
  return (
    <div id="bp-tabs" role="tablist">
      <ProjectSwitcher onShowFindings={onShowFindings} />
      {bundle?.views.map((view) => (
        <button key={view.id} role="tab" data-tab={view.id} aria-selected={view.id === activeView} onClick={() => setActiveView(view.id)}>
          {view.name}
        </button>
      ))}
    </div>
  );
};
