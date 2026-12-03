import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const MINIMAL_PROJECT_ID = 'tree-minimal';

export const MINIMAL_VIEWS = { children: 'tree', parent: 'tree-parent' };

const NODES = [
  { id: 'root', name: 'Korzeń', children: ['left', 'right'] },
  { id: 'left', name: 'Lewa gałąź', children: ['leaf'], parent: 'root' },
  { id: 'right', name: 'Prawa gałąź', parent: 'root' },
  { id: 'leaf', name: 'Liść', parent: 'left' },
];

export const MINIMAL_NODE_COUNT = NODES.length;

export const RULES_ONLY_FINDING = 'rules-only-plugin';

export const UI_RULE_MESSAGE = 'Reguła pluginu widoczna w aplikacji';

export const UI_RULE_RUNS_KEY = '__blueprintUiRuleRuns';

const UI_RULES_PLUGIN = [
  "import type { BlueprintPlugin } from '@core/model';",
  '',
  'const counter = globalThis as Record<string, unknown>;',
  '',
  'export const plugin: BlueprintPlugin = {',
  "  id: 'ui-rules',",
  '  rules: [',
  '    {',
  "      id: 'ui-rule',",
  '      check: () => {',
  `        counter.${UI_RULE_RUNS_KEY} = Number(counter.${UI_RULE_RUNS_KEY} ?? 0) + 1;`,
  `        return [{ level: 'warning', code: 'ui-rule-finding', message: '${UI_RULE_MESSAGE}' }];`,
  '      },',
  '    },',
  '  ],',
  '};',
  '',
].join('\n');

const RULES_ONLY_PLUGIN = [
  "import type { Rule } from '@core/model';",
  '',
  `export const rules: Rule[] = [{ id: 'rules-only', check: () => [{ level: 'warning', code: '${RULES_ONLY_FINDING}', message: 'Reguła z rules.ts' }] }];`,
  '',
].join('\n');

const FILES = {
  'project.yaml': `id: ${MINIMAL_PROJECT_ID}\nname: Drzewo minimalne\nviews: [${MINIMAL_VIEWS.children}, ${MINIMAL_VIEWS.parent}]\nplugins: [plugins/rules-only, plugins/ui-rules]\n`,
  'plugins/rules-only/rules.ts': RULES_ONLY_PLUGIN,
  'plugins/ui-rules/index.ts': UI_RULES_PLUGIN,
  'kinds/node.yaml': [
    'id: node',
    'name: Węzeł',
    'plural: Węzły',
    'idField: id',
    'summary: "{name}"',
    'fields:',
    '  name: { type: string, required: true }',
    '  children: { type: children, kind: node }',
    '  parent: { type: ref, kind: node }',
    '',
  ].join('\n'),
  [`views/${MINIMAL_VIEWS.children}.yaml`]: `id: ${MINIMAL_VIEWS.children}\nname: Dzieci\ntype: tree\nkind: node\nchildren: children\ntitle: "{name}"\n`,
  [`views/${MINIMAL_VIEWS.parent}.yaml`]: `id: ${MINIMAL_VIEWS.parent}\nname: Rodzic\ntype: tree\nkind: node\nparent: parent\ntitle: "{name}"\n`,
  'entities/node/_order.yaml': NODES.map((node) => `- ${node.id}\n`).join(''),
};

const entityFile = ({ id, name, children, parent }) =>
  ['---', `id: ${id}`, `name: ${name}`, ...(children ? [`children: [${children.join(', ')}]`] : []), ...(parent ? [`parent: ${parent}`] : []), '---', ''].join('\n');

export const writeMinimalProject = async (projectsDir, registry) => {
  const root = join(projectsDir, MINIMAL_PROJECT_ID);
  const files = { ...FILES, ...Object.fromEntries(NODES.map((node) => [`entities/node/${node.id}.md`, entityFile(node)])) };
  for (const [path, content] of Object.entries(files)) {
    const target = join(root, path);
    await mkdir(join(target, '..'), { recursive: true });
    await writeFile(target, content, 'utf8');
  }
  await appendFile(registry, `  - path: ${MINIMAL_PROJECT_ID}\n`, 'utf8');
  return root;
};
