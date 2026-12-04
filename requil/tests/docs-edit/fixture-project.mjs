import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const FIXTURE_PROJECT_ID = 'docs-edit';
export const LIST_VIEW_ID = 'tasks';
export const BOARD_VIEW_ID = 'board';

const lines = (...items) => `${items.join('\n')}\n`;

const FEATURE_KIND = lines(
  'id: feature',
  'name: Feature',
  'plural: Features',
  'summary: "{name}: a feature of the garden club app in group {group}"',
  'fields:',
  '  name: { type: string, required: true }',
  '  group: { type: string }',
  '  default: { type: boolean }',
  '  tasks: { type: list, of: { type: embed, kind: task } }',
);

const TASK_KIND = lines(
  'id: task',
  'name: Task',
  'plural: Tasks',
  'summary: ["{title}: a task of the garden club, now {status|label}", "{title}: a task of the garden club without a status yet"]',
  'fields:',
  '  title: { type: string, required: true }',
  '  status:',
  '    type: enum',
  '    values:',
  '      - { value: todo, label: To do }',
  '      - { value: doing, label: Doing }',
  '      - { value: done, label: Done }',
  '  owner: { type: string }',
  '  feature: { type: ref, kind: "@feature" }',
  '  size: { type: number }',
  '  notes: { type: text }',
  'sections:',
  '  - { field: notes, heading: Notes, type: text }',
);

const NOTE_KIND = lines(
  'id: note',
  'name: Note',
  'plural: Notes',
  'summary: "{title}: a working note of the garden club"',
  'body: content',
  'fields:',
  '  title: { type: string, required: true }',
  '  content: { type: text }',
);

const LIST_VIEW = lines(
  `id: ${LIST_VIEW_ID}`,
  'name: Tasks',
  'type: list',
  'kinds: [task, note]',
  'title: ["{title}", "{id}"]',
  'columns:',
  '  - { label: Title, template: ["{title}", "{id}"] }',
  '  - { label: Kind, source: kind }',
  '  - { label: Status, field: status }',
);

const BOARD_VIEW = lines(
  `id: ${BOARD_VIEW_ID}`,
  'name: Board',
  'type: kanban',
  'kind: task',
  'field: status',
  'card:',
  '  title: ["{title}", "{id}"]',
  '  fields: [owner, feature]',
  'filters:',
  '  - { field: owner, label: Owner }',
);

const SWITCHES = lines('kind: feature', 'fields:', '  name: name', '  group: group', '  default: default', 'overlays:', '  - { id: feature-tasks, op: add, source: tasks, kind: task }');

const task = (id, ...body) => lines('---', `id: ${id}`, ...body, '---');

export const PLAN_BEDS_TEXT = lines(
  '---',
  'id: plan-beds',
  'title: Plan the raised beds',
  'status: doing # moves as the work goes',
  'owner: Ana',
  'feature: compost',
  'notes:',
  '---',
  '',
  '## Notes',
  '',
  'Four beds along the fence, one of them for herbs.',
);

export const API_PROJECT_ID = 'docs-edit-api';

export const fixtureFiles = (projectId) => ({
  'project.yaml': lines(`id: ${projectId}`, 'name: Garden club', 'description: A small app for a community garden club.', `views: [${LIST_VIEW_ID}, ${BOARD_VIEW_ID}]`),
  'switches.yaml': SWITCHES,
  'kinds/feature.yaml': FEATURE_KIND,
  'kinds/task.yaml': TASK_KIND,
  'kinds/note.yaml': NOTE_KIND,
  [`views/${LIST_VIEW_ID}.yaml`]: LIST_VIEW,
  [`views/${BOARD_VIEW_ID}.yaml`]: BOARD_VIEW,
  'entities/feature/_order.yaml': lines('- compost', '- rota'),
  'entities/feature/compost.md': lines('---', 'id: compost', 'name: Compost corner', 'group: Beds', 'default: true', 'tasks:', '  - { id: order-bins, title: Order compost bins, status: todo }', '---'),
  'entities/feature/rota.md': lines('---', 'id: rota', 'name: Watering rota', 'group: People', 'default: false', '---'),
  'entities/task/_order.yaml': lines('- plan-beds', '- buy-seeds', '- fix-shed', '- sort-tools', '- water-plan'),
  'entities/task/plan-beds.md': PLAN_BEDS_TEXT,
  'entities/task/buy-seeds.md': task('buy-seeds', 'title: Buy seeds for spring', 'status: todo', 'owner: Ben'),
  'entities/task/fix-shed.md': task('fix-shed', 'title: Fix the shed door', 'status: done', 'owner: Ana'),
  'entities/task/sort-tools.md': task('sort-tools', 'title: Sort the tool wall'),
  'entities/task/water-plan.md': task('water-plan', 'title: Draft the watering plan', 'status: todo', 'when: rota'),
  'entities/note/_order.yaml': lines('- first-meeting'),
  'entities/note/first-meeting.md': lines('---', 'id: first-meeting', 'title: First meeting', '---', '', 'We agreed to start with [[task/plan-beds]] and to keep the [[@feature/compost]] corner small.'),
});

export const writeProject = async (projectsDir, projectId) => {
  for (const [path, content] of Object.entries(fixtureFiles(projectId))) {
    const target = join(projectsDir, projectId, path);
    await mkdir(join(target, '..'), { recursive: true });
    await writeFile(target, content, 'utf8');
  }
  return join(projectsDir, projectId);
};

export const writeFixtureProjects = async (projectsDir, projectIds) => {
  const dirs = [];
  for (const projectId of projectIds) dirs.push(await writeProject(projectsDir, projectId));
  const entries = projectIds.map((projectId) => `  - path: ${projectId}\n`).join('');
  await writeFile(join(projectsDir, 'registry.yaml'), `projects:\n${entries}`, 'utf8');
  return dirs;
};

export const registryOf = (projectsDir) => join(projectsDir, 'registry.yaml');
