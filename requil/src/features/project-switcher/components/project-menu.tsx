import type { RefObject } from 'react';
import type { RegistryEntry } from '@core/model';
import { RepoMenuSection } from '@features/repository';
import { PopoverMenu } from '@shared/components';
import { ProjectMenuActions } from './project-menu-actions';
import { ProjectMenuProjects } from './project-menu-projects';
import { ThemeSwitch } from './theme-switch';

type ProjectMenuProps = {
  current: RegistryEntry | null;
  others: RegistryEntry[];
  findingsCount: number;
  filter: string | null;
  triggerRef: RefObject<HTMLElement | null>;
  onFilterChange: (value: string) => void;
  onSelect: (projectId: string) => void;
  onCreate: () => void;
  onSearch: () => void;
  onShortcuts: () => void;
  onShowFindings: () => void;
  onClose: () => void;
  onReturnFocus: () => void;
};

export const ProjectMenu = ({
  current,
  others,
  findingsCount,
  filter,
  triggerRef,
  onFilterChange,
  onSelect,
  onCreate,
  onSearch,
  onShortcuts,
  onShowFindings,
  onClose,
  onReturnFocus,
}: ProjectMenuProps) => (
  <PopoverMenu label="Projects" className="bp-project-menu" triggerRef={triggerRef} onClose={onClose} onReturnFocus={onReturnFocus}>
    <ProjectMenuProjects current={current} others={others} filter={filter} onFilterChange={onFilterChange} onSelect={onSelect} onCreate={onCreate} />
    <RepoMenuSection onDone={onReturnFocus} />
    <hr />
    <ProjectMenuActions findingsCount={findingsCount} onSearch={onSearch} onShowFindings={onShowFindings} onShortcuts={onShortcuts} />
    <hr />
    <ThemeSwitch />
  </PopoverMenu>
);
