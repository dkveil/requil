import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const FIXTURE_PROJECT_ID = 'tree-focus';

export const FIXTURE_VIEW_ID = 'map';

const STEPS = [
  { id: 'start', name: 'Start', type: 'screen', children: ['browse', 'account'] },
  { id: 'browse', name: 'Browse', type: 'screen', children: ['search', 'details'] },
  { id: 'search', name: 'Search', type: 'process' },
  { id: 'details', name: 'Details', type: 'screen', children: ['checkout'] },
  { id: 'checkout', name: 'Checkout', type: 'screen' },
  { id: 'account', name: 'Account', type: 'screen', children: ['profile', 'settings'] },
  { id: 'profile', name: 'Profile', type: 'screen' },
  { id: 'settings', name: 'Settings', type: 'process' },
  { id: 'admin', name: 'Admin', type: 'screen', children: ['reports', 'back'] },
  { id: 'reports', name: 'Reports', type: 'process' },
  { id: 'back', name: 'Back to checkout', type: 'screen', goto: 'checkout' },
];

export const FIXTURE_NODE_COUNT = STEPS.length;

const STEP_KIND = [
  'id: step',
  'name: Step',
  'plural: Steps',
  'idField: id',
  'summary: "{name}"',
  'fields:',
  '  name: { type: string, required: true }',
  '  type: { type: enum, values: [{ value: screen, label: Screen }, { value: process, label: Process }] }',
  '  goto: { type: string }',
  '  children: { type: children, kind: step }',
  '',
].join('\n');

const TOGGLE_KIND = ['id: toggle', 'name: Switch', 'fields:', '  name: { type: string }', ''].join('\n');

const MAP_VIEW = [
  `id: ${FIXTURE_VIEW_ID}`,
  'name: Map',
  'type: tree',
  'kind: step',
  'children: children',
  'title: "{name}"',
  'variant: { field: type }',
  'anchors: { field: id, goto: goto }',
  'index: { label: "{name}" }',
  '',
].join('\n');

const stepFile = ({ id, name, type, children, goto }) =>
  ['---', `id: ${id}`, `name: ${name}`, `type: ${type}`, ...(goto ? [`goto: ${goto}`] : []), ...(children ? [`children: [${children.join(', ')}]`] : []), '---', ''].join('\n');

const FILES = {
  'project.yaml': `id: ${FIXTURE_PROJECT_ID}\nname: Tree focus\nviews: [${FIXTURE_VIEW_ID}]\n`,
  'switches.yaml': 'kind: toggle\n',
  'kinds/step.yaml': STEP_KIND,
  'kinds/toggle.yaml': TOGGLE_KIND,
  [`views/${FIXTURE_VIEW_ID}.yaml`]: MAP_VIEW,
  'entities/toggle/beta.md': '---\nid: beta\nname: Beta\n---\n',
  'entities/step/_order.yaml': STEPS.map((step) => `- ${step.id}\n`).join(''),
  ...Object.fromEntries(STEPS.map((step) => [`entities/step/${step.id}.md`, stepFile(step)])),
};

export const writeFixtureProject = async (projectsDir) => {
  for (const [path, content] of Object.entries(FILES)) {
    const target = join(projectsDir, FIXTURE_PROJECT_ID, path);
    await mkdir(join(target, '..'), { recursive: true });
    await writeFile(target, content, 'utf8');
  }
  const registry = join(projectsDir, 'registry.yaml');
  await writeFile(registry, `projects:\n  - path: ${FIXTURE_PROJECT_ID}\n`, 'utf8');
  return registry;
};
