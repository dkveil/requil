import type { RegistryEntry } from '@core/model';
import { Icon } from '@shared/components';

type ProjectMenuProjectsProps = {
  current: RegistryEntry | null;
  others: RegistryEntry[];
  filter: string | null;
  onFilterChange: (value: string) => void;
  onSelect: (projectId: string) => void;
  onCreate: () => void;
};

export const ProjectMenuProjects = ({ current, others, filter, onFilterChange, onSelect, onCreate }: ProjectMenuProjectsProps) => (
  <>
    {current && (
      <button
        type="button"
        role="menuitemradio"
        aria-checked="true"
        className="bp-project-current"
        data-bp-project={current.id}
        data-bp-initial
        title={current.description}
        onClick={() => onSelect(current.id)}
      >
        <b>{current.name}</b>
        {current.description && <small>{current.description}</small>}
      </button>
    )}
    <hr />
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
    {others.map((project) => (
      <button
        key={project.id}
        type="button"
        role="menuitemradio"
        aria-checked="false"
        className="bp-project-row"
        data-bp-project={project.id}
        title={project.description}
        onClick={() => onSelect(project.id)}
      >
        {project.name}
      </button>
    ))}
    {filter && !others.length && <p className="bp-project-menu-empty">No project matches.</p>}
    {!current && !others.length && !filter && <p className="bp-project-menu-empty">The registry is empty.</p>}
    <button type="button" role="menuitem" className="bp-project-menu-item" data-bp-action="new-project" onClick={onCreate}>
      <Icon name="plus" />
      <span>New project…</span>
    </button>
  </>
);
