import { useFindings } from '@entities/project';
import { RepoOverlays, RepoSwitchBadge } from '@features/repository';
import { useProjectSwitcher } from '../hooks/use-project-switcher';
import { NewProjectDialog } from './new-project-dialog';
import { ProjectMenu } from './project-menu';

type ProjectSwitcherProps = { onShowFindings: () => void };

export const ProjectSwitcher = ({ onShowFindings }: ProjectSwitcherProps) => {
  const switcher = useProjectSwitcher({ onShowFindings });
  const findings = useFindings();
  const errorCount = findings.filter((finding) => finding.level === 'error').length;
  return (
    <>
      <button
        ref={switcher.buttonRef}
        type="button"
        className="bp-project-switch"
        aria-haspopup="menu"
        aria-expanded={switcher.isMenuOpen}
        title="Switch project"
        onClick={switcher.toggleMenu}
      >
        {switcher.activeName}
        {errorCount > 0 && <i className="bp-project-switch-errors">{errorCount}</i>}
        <RepoSwitchBadge />
      </button>
      {switcher.isMenuOpen && (
        <ProjectMenu
          current={switcher.currentProject}
          others={switcher.otherProjects}
          findingsCount={findings.length}
          filter={switcher.isFilterShown ? switcher.filter : null}
          triggerRef={switcher.buttonRef}
          onFilterChange={switcher.setFilter}
          onSelect={switcher.handleSelect}
          onCreate={switcher.handleCreate}
          onSearch={switcher.handleSearch}
          onShortcuts={switcher.handleShortcuts}
          onShowFindings={switcher.handleShowFindings}
          onClose={switcher.closeMenu}
          onReturnFocus={switcher.returnFromMenu}
        />
      )}
      {switcher.isDialogOpen && <NewProjectDialog onClose={switcher.closeDialog} />}
      <RepoOverlays />
    </>
  );
};
