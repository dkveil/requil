import type { RegistryEntry, ViewDef } from '@core/model';
import { tabGroupOf, viewsInTabOrder } from '@core/views';
import { THEMES, type Theme } from '@shared/lib/theme';
import type { ShellOverlay } from '@features/shortcuts';
import { matchesQuery } from './matches-query';
import type { PaletteGroup, PaletteItem } from './palette-item.types';

const THEME_TITLES: Record<Theme, string> = {
  classic: 'Theme: classic',
  minimal: 'Theme: minimal light',
  'minimal-dark': 'Theme: minimal dark',
  'minimal-system': 'Theme: minimal, follow system',
};

type ShellActions = {
  showView: (viewId: string) => void;
  openProject: (projectId: string) => void;
  setTheme: (theme: Theme) => void;
  openOverlay: (overlay: ShellOverlay) => void;
};

type BuildShellGroupsParams = {
  query: string;
  views: ViewDef[];
  activeView: string;
  projects: RegistryEntry[];
  activeProject: string | null;
  theme: Theme;
  findingsCount: number;
  actions: ShellActions;
};

const filterItems = (query: string, items: PaletteItem[]) => items.filter((item) => matchesQuery(query, item.title, item.detail));

const toGroup = (id: string, title: string, items: PaletteItem[]): PaletteGroup[] => (items.length ? [{ id, title, items }] : []);

export const buildShellGroups = ({ query, views, activeView, projects, activeProject, theme, findingsCount, actions }: BuildShellGroupsParams): PaletteGroup[] => {
  const viewItems = viewsInTabOrder(views).map((view) => ({
    id: `view:${view.id}`,
    title: view.name,
    detail: tabGroupOf(view) ?? '',
    meta: view.id === activeView ? 'current view' : 'view',
    run: () => actions.showView(view.id),
  }));
  const projectItems = projects.map((project) => ({
    id: `project:${project.id}`,
    title: project.name,
    detail: project.description ?? '',
    meta: project.id === activeProject ? 'current project' : 'project',
    run: () => actions.openProject(project.id),
  }));
  const commandItems: PaletteItem[] = [
    { id: 'command:new-project', title: 'New project…', detail: 'Create an empty project, from a template or as a copy', meta: 'command', run: () => actions.openOverlay('new-project') },
    { id: 'command:findings', title: 'Load findings', detail: 'Errors and warnings from project files', meta: String(findingsCount), run: () => actions.openOverlay('findings') },
    { id: 'command:shortcuts', title: 'Keyboard shortcuts', detail: 'All shortcuts', meta: '?', run: () => actions.openOverlay('shortcuts') },
    ...THEMES.map((option) => ({
      id: `command:theme:${option}`,
      title: THEME_TITLES[option],
      detail: '',
      meta: option === theme ? 'active' : 'command',
      run: () => actions.setTheme(option),
    })),
  ];
  return [
    ...toGroup('views', 'Views', filterItems(query, viewItems)),
    ...toGroup('projects', 'Projects', filterItems(query, projectItems)),
    ...toGroup('commands', 'Commands', filterItems(query, commandItems)),
  ];
};
