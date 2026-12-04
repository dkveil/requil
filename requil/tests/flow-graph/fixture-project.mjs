import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const FIXTURE_PROJECT_ID = 'flow-graph';

export const FIXTURE_VIEW_ID = 'map';

export const PLAIN_PROJECT_ID = 'flow-plain';

export const FIGMA_URL = 'https://www.figma.com/design/AbC123/Shop?node-id=1-2';

export const PASTED_URL = 'https://example.com/specs/catalog';

export const BOARD_VIEW_ID = 'board';

const STEPS = [
  { id: 'home', name: 'Home', anchor: 'home', children: ['login', 'catalog'] },
  { id: 'login', name: 'Login', anchor: 'login', children: ['reset', 'panel'] },
  { id: 'reset', name: 'Reset', children: ['reset-done'] },
  { id: 'reset-done', name: 'Reset done', children: ['to-login'] },
  { id: 'to-login', name: 'To login', goto: 'login', label: 'back' },
  { id: 'panel', name: 'Panel', anchor: 'panel', scope: true, children: ['dashboard', 'orders'] },
  { id: 'dashboard', name: 'Dashboard', anchor: 'dashboard', children: ['to-orders'] },
  { id: 'to-orders', name: 'To orders', goto: 'orders', label: 'open orders' },
  { id: 'orders', name: 'Orders', anchor: 'orders', children: ['order-detail'] },
  { id: 'order-detail', name: 'Order detail', figma: FIGMA_URL },
  { id: 'catalog', name: 'Catalog', anchor: 'catalog', children: ['product'] },
  { id: 'product', name: 'Product', children: ['to-landing'] },
  { id: 'to-landing', name: 'To landing', goto: 'landing', label: 'sign in' },
  { id: 'admin', name: 'Admin', anchor: 'admin', children: ['audit', 'to-orders-admin'] },
  { id: 'audit', name: 'Audit' },
  { id: 'to-orders-admin', name: 'To orders from admin', goto: 'orders' },
];

export const FIXTURE_NODE_COUNT = STEPS.length;

export const TRANSITION_COUNT = STEPS.filter((step) => step.goto).length;

const STEP_KIND = [
  'id: step',
  'name: Step',
  'plural: Steps',
  'idField: id',
  'summary: "{name}"',
  'fields:',
  '  name: { type: string, required: true }',
  '  anchor: { type: string }',
  '  goto: { type: string }',
  '  label: { type: string }',
  '  scope: { type: boolean }',
  '  figma: { type: url }',
  '  children: { type: children, kind: step }',
  '',
].join('\n');

const TOGGLE_KIND = ['id: toggle', 'name: Switch', 'fields:', '  name: { type: string }', '  default: { type: boolean }', ''].join('\n');

const MAP_VIEW = [
  `id: ${FIXTURE_VIEW_ID}`,
  'name: Map',
  'type: tree',
  'kind: step',
  'children: children',
  'title: "{name}"',
  'edgeLabel: "{label}"',
  'anchors:',
  '  field: anchor',
  '  goto: goto',
  '  draw: link',
  '  aliases:',
  '    - { anchor: landing, switch: beta, on: dashboard, off: orders }',
  'scope: { field: scope }',
  'index: { label: "{name}" }',
  '',
].join('\n');

const BOARD_VIEW = [`id: ${BOARD_VIEW_ID}`, 'name: Board', 'type: graph', 'onCardClick: details', 'autoLayout: { mode: kinds }', 'nodes:', '  - kind: step', '    card: { type: note, title: "{name}", items: tags }', ''].join('\n');

const line = (key, value) => (value == null ? [] : [`${key}: ${value}`]);

const stepFile = ({ id, name, anchor, goto, label, scope, figma, children }) =>
  [
    '---',
    `id: ${id}`,
    `name: ${name}`,
    ...line('anchor', anchor),
    ...line('goto', goto),
    ...line('label', label),
    ...line('scope', scope),
    ...line('figma', figma),
    ...(children ? [`children: [${children.join(', ')}]`] : []),
    '---',
    '',
  ].join('\n');

const FILES = {
  'project.yaml': `id: ${FIXTURE_PROJECT_ID}\nname: Flow graph\nviews: [${FIXTURE_VIEW_ID}, ${BOARD_VIEW_ID}]\n`,
  'switches.yaml': 'kind: toggle\n',
  'kinds/step.yaml': STEP_KIND,
  'kinds/toggle.yaml': TOGGLE_KIND,
  [`views/${FIXTURE_VIEW_ID}.yaml`]: MAP_VIEW,
  [`views/${BOARD_VIEW_ID}.yaml`]: BOARD_VIEW,
  'entities/toggle/beta.md': '---\nid: beta\nname: Beta\n---\n',
  'entities/step/_order.yaml': STEPS.map((step) => `- ${step.id}\n`).join(''),
  ...Object.fromEntries(STEPS.map((step) => [`entities/step/${step.id}.md`, stepFile(step)])),
};

const PLAIN_FILES = {
  ...Object.fromEntries(Object.entries(FILES).filter(([path]) => path !== 'switches.yaml' && !path.startsWith('entities/toggle') && path !== 'kinds/toggle.yaml')),
  'project.yaml': `id: ${PLAIN_PROJECT_ID}\nname: Flow without switches\nviews: [${FIXTURE_VIEW_ID}, ${BOARD_VIEW_ID}]\n`,
};

const writeProject = async (projectsDir, id, files) => {
  for (const [path, content] of Object.entries(files)) {
    const target = join(projectsDir, id, path);
    await mkdir(join(target, '..'), { recursive: true });
    await writeFile(target, content, 'utf8');
  }
};

export const writeFixtureProject = async (projectsDir) => {
  await writeProject(projectsDir, FIXTURE_PROJECT_ID, FILES);
  await writeProject(projectsDir, PLAIN_PROJECT_ID, PLAIN_FILES);
  const registry = join(projectsDir, 'registry.yaml');
  await writeFile(registry, `projects:\n  - path: ${FIXTURE_PROJECT_ID}\n  - path: ${PLAIN_PROJECT_ID}\n`, 'utf8');
  return { registry, projectDir: join(projectsDir, FIXTURE_PROJECT_ID) };
};
