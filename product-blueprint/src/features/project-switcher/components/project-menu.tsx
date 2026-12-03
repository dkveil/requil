import type { Ref } from 'react';
import { createPortal } from 'react-dom';
import type { RegistryEntry } from '@core/model';
import { ShortcutKeys, MOD_KEY } from '@features/shortcuts';
import { ThemeMenuItems } from './theme-menu-items';

type ProjectMenuProps = {
  projects: RegistryEntry[];
  activeId: string | null;
  findingsCount: number;
  filter: string | null;
  onFilterChange: (value: string) => void;
  onSelect: (projectId: string) => void;
  onCreate: () => void;
  onSearch: () => void;
  onShortcuts: () => void;
  onShowFindings: () => void;
  ref?: Ref<HTMLDivElement>;
};

export const ProjectMenu = ({
  projects,
  activeId,
  findingsCount,
  filter,
  onFilterChange,
  onSelect,
  onCreate,
  onSearch,
  onShortcuts,
  onShowFindings,
  ref,
}: ProjectMenuProps) =>
  createPortal(
    <div ref={ref} className="bp-project-menu" role="menu" aria-label="Projects">
      <h3>Projects</h3>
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
      <hr />
      <button type="button" role="menuitem" data-bp-action="search" className="bp-project-menu-shortcut" onClick={onSearch}>
        Szukaj… <ShortcutKeys keys={[[MOD_KEY, 'K']]} />
      </button>
      <button type="button" role="menuitem" data-bp-action="new-project" onClick={onCreate}>
        New project…
      </button>
      <button type="button" role="menuitem" data-bp-action="findings" onClick={onShowFindings}>
        Znaleziska wczytania <span className="bp-project-menu-count">{findingsCount}</span>
      </button>
      <button type="button" role="menuitem" data-bp-action="shortcuts" className="bp-project-menu-shortcut" onClick={onShortcuts}>
        Keyboard shortcuts <ShortcutKeys keys={[['?']]} />
      </button>
      <hr />
      <ThemeMenuItems />
    </div>,
    document.body,
  );
