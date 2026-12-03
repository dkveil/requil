import type { RefObject } from 'react';
import type { RegistryEntry } from '@core/model';
import { RepoMenuSection } from '@features/repository';
import { ShortcutKeys, MOD_KEY } from '@features/shortcuts';
import { PopoverMenu } from '@shared/components';
import { ThemeMenuItems } from './theme-menu-items';

type ProjectMenuProps = {
  projects: RegistryEntry[];
  activeId: string | null;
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

const MENU_LABEL = 'Projects';

export const ProjectMenu = ({
  projects,
  activeId,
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
  <PopoverMenu label={MENU_LABEL} className="bp-project-menu" triggerRef={triggerRef} onClose={onClose} onReturnFocus={onReturnFocus}>
    <h3>{MENU_LABEL}</h3>
    {filter != null && (
      <input
        className="bp-project-menu-filter"
        type="search"
        aria-label="Filter projects"
        placeholder="Filter projects…"
        value={filter}
        onChange={(event) => onFilterChange(event.target.value)}
      />
    )}
    {projects.map((project) => (
      <button
        key={project.id}
        type="button"
        role="menuitemradio"
        aria-checked={project.id === activeId}
        data-bp-project={project.id}
        onClick={() => onSelect(project.id)}
      >
        <b>{project.name}</b>
        {project.description && <small>{project.description}</small>}
      </button>
    ))}
    {!projects.length && <p className="bp-project-menu-empty">{filter ? 'No project matches.' : 'The registry is empty.'}</p>}
    <RepoMenuSection onDone={onReturnFocus} />
    <hr />
    <button type="button" role="menuitem" data-bp-action="search" className="bp-project-menu-shortcut" onClick={onSearch}>
      Search… <ShortcutKeys keys={[[MOD_KEY, 'K']]} />
    </button>
    <button type="button" role="menuitem" data-bp-action="new-project" onClick={onCreate}>
      New project…
    </button>
    <button type="button" role="menuitem" data-bp-action="findings" onClick={onShowFindings}>
      Load findings <span className="bp-project-menu-count">{findingsCount}</span>
    </button>
    <button type="button" role="menuitem" data-bp-action="shortcuts" className="bp-project-menu-shortcut" onClick={onShortcuts}>
      Keyboard shortcuts <ShortcutKeys keys={[['?']]} />
    </button>
    <hr />
    <ThemeMenuItems />
  </PopoverMenu>
);
