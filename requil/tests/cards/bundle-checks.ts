import { buildBundle } from '@core/bundle';
import { createSwitchEngine } from '@core/switches';
import { checkProject, parseGraphConfig } from '@core/views';
import { expandCardTemplate } from '@shared/lib/html-card';
import { buildGraphNodes } from '@features/graph-view/model/build-graph-nodes';
import { htmlCardScope } from '@features/graph-view/model/html-card-scope';
import { element, text, type Check } from './template-tree';

const KIND_FILE = [
  'id: item',
  'name: Item',
  'fields:',
  '  name: { type: string }',
  '  owner: { type: ref, kind: item }',
  '  parts: { type: list, of: { type: object, fields: { label: { type: string }, link: { type: ref, kind: item } } } }',
  '  tags: { type: list, of: { type: string } }',
  '',
].join('\n');

const boardView = (id: string, template: string) =>
  [`id: ${id}`, `name: ${id}`, 'type: graph', 'nodes:', '  - kind: item', `    card: { type: html, template: ${template}, width: 320 }`, ''].join('\n');

const FILES: Record<string, string> = {
  'project.yaml': 'id: cards-sample\nname: Cards sample\nviews: [board, broken, invalid]\n',
  'kinds/item.yaml': KIND_FILE,
  'entities/item/one.md': '---\nid: one\nname: One\nowner: two\nparts:\n  - { label: First, link: two }\n  - { label: Second }\ntags: [red, blue]\n---\n',
  'entities/item/two.md': '---\nid: two\nname: Two & <b>\n---\n',
  'cards/item.html': '<h2>{name}</h2>',
  'views/board.yaml': boardView('board', 'cards/item.html'),
  'views/broken.yaml': boardView('broken', 'cards/missing.html'),
  'views/invalid.yaml': boardView('invalid', 'cards/item.txt'),
};

const nodeCard = (view: Record<string, unknown> | undefined) => {
  const nodes = view?.nodes;
  return Array.isArray(nodes) ? nodes[0]?.card : undefined;
};

const realAdapterCheck = (bundle: ReturnType<typeof buildBundle>): Check => {
  const view = bundle.views.find((candidate) => candidate.id === 'board');
  const config = view ? parseGraphConfig(view).config : null;
  if (!config) return { label: 'real scope: the board parses', ok: false };
  const engine = createSwitchEngine(bundle);
  const switchState = engine.restore({});
  const node = buildGraphNodes({ config, engine, switchState, positions: {} }).find((candidate) => candidate.id === 'one');
  if (!node) return { label: 'real scope: node "one" exists', ok: false };
  const { root, adapter } = htmlCardScope({ bundle, engine, switchState, litSwitch: null }, node);
  const nodes = [
    element('h2', { title: '{$kindName} {$id}' }, text('{name} / {owner.name}')),
    element('li', { 'data-each': 'parts' }, text('{label}:{link.name}:{^name}')),
    element('i', { 'data-if': 'missing' }, text('x')),
    element('b', { 'data-each': 'tags' }, text('{$item}')),
  ];
  const actual = expandCardTemplate(nodes, root, adapter);
  const expected = '<h2 title="Item one">One / Two &amp; &lt;b&gt;</h2><li>First:Two &amp; &lt;b&gt;:One</li><li>Second::One</li><b>red</b><b>blue</b>';
  return { label: 'real scope: reference hops, item scope, ^ parent, $item, $id and $kindName', ok: actual === expected, detail: actual };
};

export const bundleChecks = (): Check[] => {
  const bundle = buildBundle(FILES, '/cards-sample');
  const board = bundle.views.find((view) => view.id === 'board');
  const broken = bundle.views.find((view) => view.id === 'broken');
  const missing = bundle.findings.filter((finding) => finding.code === 'card-template-missing');
  const viewErrors = checkProject(bundle).filter((finding) => finding.code === 'view-config');
  return [
    { label: 'load: the template text is attached to the card', ok: nodeCard(board)?.html === '<h2>{name}</h2>', detail: JSON.stringify(nodeCard(board)) },
    {
      label: 'load: a missing template is the error finding card-template-missing',
      ok: missing.length === 1 && missing[0]?.level === 'error' && missing[0]?.file === 'views/broken.yaml' && !nodeCard(broken)?.html,
      detail: JSON.stringify(missing),
    },
    { label: 'schema: the html card is a valid board card', ok: !!board && parseGraphConfig(board).error == null, detail: board ? String(parseGraphConfig(board).error) : 'no board' },
    {
      label: 'schema: a template that is not an .html file is a view-config error',
      ok: viewErrors.length === 1 && viewErrors[0]?.file === 'views/invalid.yaml',
      detail: JSON.stringify(viewErrors),
    },
    realAdapterCheck(bundle),
  ];
};
