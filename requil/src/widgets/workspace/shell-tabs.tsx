import { LitStagesBar } from '@features/concepts';
import { ProjectSwitcher } from '@features/project-switcher';
import { ViewTabs } from '@features/view-tabs';

type ShellTabsProps = { onShowFindings: () => void };

export const ShellTabs = ({ onShowFindings }: ShellTabsProps) => (
  <div id="bp-tabs" role="tablist">
    <ProjectSwitcher onShowFindings={onShowFindings} />
    <ViewTabs />
    <LitStagesBar />
  </div>
);
