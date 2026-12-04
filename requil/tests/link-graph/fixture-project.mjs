import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const PROJECT_ID = 'link-graph';
export const LINKS_VIEW_ID = 'links';
export const BOARD_VIEW_ID = 'board';
export const BLANK_VIEW_ID = 'blank';
export const QUIET_VIEW_ID = 'quiet';

const lines = (...items) => `${items.join('\n')}\n`;

const entity = (id, ...fields) => lines('---', `id: ${id}`, ...fields, '---');

const FEATURE_KIND = lines(
  'id: feature',
  'name: Feature',
  'plural: Features',
  'summary: "{name}: a feature of the bakery app"',
  'fields:',
  '  name: { type: string, required: true }',
  '  group: { type: string }',
  '  default: { type: boolean }',
  '  screens: { type: list, of: { type: embed, kind: screen } }',
);

const SCREEN_KIND = lines(
  'id: screen',
  'name: Screen',
  'plural: Screens',
  'summary: "{name}: a screen of the bakery app"',
  'fields:',
  '  name: { type: string, required: true }',
  '  uses: { type: list, of: { type: ref, kind: service } }',
  '  next: { type: ref, kind: screen }',
);

const SERVICE_KIND = lines(
  'id: service',
  'name: Service',
  'plural: Services',
  'summary: "{name}: a service behind the bakery app"',
  'fields:',
  '  name: { type: string, required: true }',
  '  reads: { type: list, of: { type: ref, kind: store } }',
  '  writes: { type: list, of: { type: ref, kind: store } }',
);

const STORE_KIND = lines(
  'id: store',
  'name: Store',
  'plural: Stores',
  'summary: "{name}: a data store of the bakery app"',
  'fields:',
  '  name: { type: string, required: true }',
  '  notes: { type: text }',
);

const IDEA_KIND = lines('id: idea', 'name: Idea', 'plural: Ideas', 'summary: "{name}: an idea for the bakery app"', 'fields:', '  name: { type: string, required: true }', '  about: { type: ref, kind: store }');

const SWITCHES = lines('kind: feature', 'fields:', '  name: name', '  group: group', '  default: default', 'overlays:', '  - { id: feature-screens, op: add, source: screens, kind: screen }');

const LINKS_VIEW = lines(`id: ${LINKS_VIEW_ID}`, 'name: Links', 'type: links');

const QUIET_VIEW = lines(`id: ${QUIET_VIEW_ID}`, 'name: Quiet links', 'type: links', 'kinds: [screen, service, store]', 'relations: [references]', 'hideOrphans: true');

const card = (kind) => [`  - kind: ${kind}`, '    card: { type: list, title: ["{name}", "{id}"], items: uses }'];

const BOARD_VIEW = lines(
  `id: ${BOARD_VIEW_ID}`,
  'name: Board',
  'type: graph',
  'onCardClick: details',
  'refEdges: true',
  'autoLayout: { mode: kinds }',
  'nodes:',
  ...card('screen'),
  ...card('service'),
  ...card('store'),
);

const BLANK_VIEW = lines(`id: ${BLANK_VIEW_ID}`, 'name: Ideas', 'type: graph', 'refEdges: true', 'nodes:', '  - kind: idea', '    card: { type: note, title: ["{name}", "{id}"], items: tags }');

const CONCEPT = lines(
  'id: ordering',
  'name: Ordering',
  'status: draft',
  'color: "#0d9488"',
  'features:',
  '  - preorders',
  '  - loyalty',
  'stages:',
  '  - { id: first, name: First orders, features: [preorders] }',
);

export const FILES = {
  'project.yaml': lines(`id: ${PROJECT_ID}`, 'name: Corner bakery', 'description: A small app for a neighbourhood bakery.', `views: [${LINKS_VIEW_ID}, ${BOARD_VIEW_ID}, ${BLANK_VIEW_ID}, ${QUIET_VIEW_ID}]`),
  'switches.yaml': SWITCHES,
  'kinds/feature.yaml': FEATURE_KIND,
  'kinds/screen.yaml': SCREEN_KIND,
  'kinds/service.yaml': SERVICE_KIND,
  'kinds/store.yaml': STORE_KIND,
  'kinds/idea.yaml': IDEA_KIND,
  [`views/${LINKS_VIEW_ID}.yaml`]: LINKS_VIEW,
  [`views/${BOARD_VIEW_ID}.yaml`]: BOARD_VIEW,
  [`views/${BLANK_VIEW_ID}.yaml`]: BLANK_VIEW,
  [`views/${QUIET_VIEW_ID}.yaml`]: QUIET_VIEW,
  'concepts/ordering.yaml': CONCEPT,
  'entities/feature/_order.yaml': lines('- preorders', '- loyalty'),
  'entities/feature/preorders.md': entity('preorders', 'name: Preorders', 'group: Orders', 'default: true', 'screens:', '  - { id: preorder-form, name: Preorder form, uses: [orders-api] }'),
  'entities/feature/loyalty.md': entity('loyalty', 'name: Loyalty card', 'group: People', 'default: false'),
  'entities/screen/_order.yaml': lines('- home', '- menu', '- basket', '- stamps'),
  'entities/screen/home.md': entity('home', 'name: Home', 'uses: [catalog-api]', 'next: menu'),
  'entities/screen/menu.md': entity('menu', 'name: Menu', 'uses: [catalog-api]'),
  'entities/screen/basket.md': entity('basket', 'name: Basket', 'uses: [orders-api]'),
  'entities/screen/stamps.md': entity('stamps', 'name: Stamp card', 'when: loyalty'),
  'entities/service/_order.yaml': lines('- catalog-api', '- orders-api', '- mail-api'),
  'entities/service/catalog-api.md': entity('catalog-api', 'name: Catalog API', 'reads: [products]'),
  'entities/service/orders-api.md': entity('orders-api', 'name: Orders API', 'reads: [products]', 'writes: [orders]'),
  'entities/service/mail-api.md': entity('mail-api', 'name: Mail API'),
  'entities/store/_order.yaml': lines('- products', '- orders', '- archive'),
  'entities/store/products.md': entity('products', 'name: Products', 'notes: Prices and photos. See [[service/catalog-api]].'),
  'entities/store/orders.md': entity('orders', 'name: Orders'),
  'entities/store/archive.md': entity('archive', 'name: Archive'),
};

export const writeProject = async (projectsDir, files = FILES, projectId = PROJECT_ID) => {
  for (const [path, content] of Object.entries(files)) {
    const target = join(projectsDir, projectId, path);
    await mkdir(join(target, '..'), { recursive: true });
    await writeFile(target, content, 'utf8');
  }
  return join(projectsDir, projectId);
};

export const writeRegistry = async (projectsDir, projectIds) => {
  const path = join(projectsDir, 'registry.yaml');
  await writeFile(path, `projects:\n${projectIds.map((id) => `  - path: ${id}\n`).join('')}`, 'utf8');
  return path;
};
