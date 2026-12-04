import { cp, mkdir, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { EXAMPLES_DIR } from '../support/paths.mjs';

export const PLAIN_PROJECT = { id: 'tabs-plain', name: 'Plain tabs', views: [['home', 'Home'], ['notes', 'Notes'], ['guide', 'Guide']] };
export const GROUPS_PROJECT = { id: 'tabs-groups', name: 'Grouped tabs' };
export const DEMO_PROJECT_ID = 'demo';
const PERSONAL_STATE_FILE = 'state.json';
export const EXTRA_PROJECT_COUNT = 6;
export const extraProjectId = (index) => `extra-${index}`;

export const FLOW_VIEW = ['id: notes', 'name: Notes', 'type: html', 'meta: {owner: docs, tags: [one, two]}', ''].join('\n');

export const COMMENTED_VIEW = ['# The guide for new readers.', 'id: guide', 'name: Guide', 'type: html # a free page', 'file: views/guide.html', ''].join('\n');

const GROUPED_VIEWS = {
  home: ['id: home', 'name: Home', 'type: html', ''].join('\n'),
  notes: ['id: notes', 'name: Notes', 'type: html', 'tabGroup: Docs', ''].join('\n'),
  guide: COMMENTED_VIEW.replace('type: html # a free page\n', 'type: html # a free page\ntabGroup: Docs\n'),
  faq: ['id: faq', 'name: Questions', 'type: html', ''].join('\n'),
  changes: ['id: changes', 'name: Changes', 'type: html', 'tabGroup: Docs', ''].join('\n'),
};

export const GROUPED_ORDER = ['home', 'notes', 'faq', 'guide', 'changes'];

const writeProject = async (root, id, name, views, order, descriptions = '') => {
  const dir = join(root, id);
  await mkdir(join(dir, 'views'), { recursive: true });
  await writeFile(join(dir, 'project.yaml'), `id: ${id}\nname: ${name}\n${descriptions}views: [${order.join(', ')}]\n`, 'utf8');
  for (const [viewId, text] of Object.entries(views)) {
    await writeFile(join(dir, 'views', `${viewId}.yaml`), text, 'utf8');
    await writeFile(join(dir, 'views', `${viewId}.html`), `<h1>${viewId}</h1>\n`, 'utf8');
  }
};

const SPECIAL_PLAIN_VIEWS = { notes: FLOW_VIEW, guide: COMMENTED_VIEW };

const plainViews = () => Object.fromEntries(PLAIN_PROJECT.views.map(([id, name]) => [id, SPECIAL_PLAIN_VIEWS[id] ?? `id: ${id}\nname: ${name}\ntype: html\n`]));

export const writeFixtureProjects = async (root) => {
  await writeProject(root, PLAIN_PROJECT.id, PLAIN_PROJECT.name, plainViews(), PLAIN_PROJECT.views.map(([id]) => id), 'description: Three pages without groups for the tab bar tests.\n');
  await writeProject(root, GROUPS_PROJECT.id, GROUPS_PROJECT.name, GROUPED_VIEWS, GROUPED_ORDER);
  for (let index = 1; index <= EXTRA_PROJECT_COUNT; index += 1) {
    await writeProject(root, extraProjectId(index), `Extra project ${index}`, { page: 'id: page\nname: Page\ntype: html\n' }, ['page']);
  }
  await cp(join(EXAMPLES_DIR, DEMO_PROJECT_ID), join(root, DEMO_PROJECT_ID), { recursive: true, filter: (source) => basename(source) !== PERSONAL_STATE_FILE });
  const ids = [PLAIN_PROJECT.id, GROUPS_PROJECT.id, DEMO_PROJECT_ID, ...Array.from({ length: EXTRA_PROJECT_COUNT }, (_, index) => extraProjectId(index + 1))];
  const registry = join(root, 'registry.yaml');
  await writeFile(registry, `projects:\n${ids.map((id) => `  - path: ${id}\n`).join('')}`, 'utf8');
  return registry;
};
