import { isWebUrl, linkFieldsOf } from '@core/data';
import type { KindDef } from '@core/model';
import type { TreeNode } from '@features/tree-view/model/build-tree-nodes';
import { buildIndexEntries } from '@features/tree-view/model/index-entries';
import { entryLayers } from '@features/tree-view/model/index-layers';
import { joinPaths } from '@features/tree-view/model/joined-links';
import { liftRoots } from '@features/tree-view/model/lift-roots';
import { assignRanks } from '@features/tree-view/model/rank-columns';
import { freeChannel } from '@features/tree-view/model/route-links';
import { collectFocus } from '@features/tree-view/model/spotlight';

type Check = { label: string; ok: boolean; detail?: string };

type Spec = { id: string; goto?: string; anchor?: string; scope?: boolean; children?: Spec[] };

const toNode = ({ id, children = [], ...data }: Spec): TreeNode => ({ id, kind: 'step', data: { id, ...data }, children: children.map(toNode) });

const FOREST = [
  toNode({
    id: 'a',
    anchor: 'a',
    children: [
      { id: 'b', children: [{ id: 'b-out', goto: 'hub' }, { id: 'b-back', goto: 'a' }] },
      { id: 'area', scope: true, children: [{ id: 'hub', anchor: 'hub', children: [{ id: 'leaf' }] }] },
    ],
  }),
  toNode({ id: 'c', children: [{ id: 'd', children: [{ id: 'e', children: [{ id: 'e-out', goto: 'hub' }] }] }, { id: 'lost', goto: 'nowhere' }] }),
];

const text = (node: TreeNode, key: string) => (typeof node.data[key] === 'string' ? String(node.data[key]) : '');

const rankChecks = (): Check[] => {
  const { ranks, backLinks } = assignRanks(['a', 'b', 'c', 'd'], [{ from: 'a', to: 'b' }, { from: 'c', to: 'd' }], [
    { from: 'b', to: 'd' },
    { from: 'd', to: 'a' },
    { from: 'd', to: 'd' },
  ]);
  return [
    { label: 'ranks: a converged node is right of every source', ok: (ranks.get('d') ?? 0) > (ranks.get('b') ?? 0) && (ranks.get('d') ?? 0) > (ranks.get('c') ?? 0), detail: JSON.stringify([...ranks]) },
    { label: 'ranks: a link that closes a cycle is a back link and does not move ranks', ok: backLinks.has(1) && backLinks.has(2) && !backLinks.has(0) && ranks.get('a') === 0, detail: JSON.stringify([...backLinks]) },
  ];
};

const graphChecks = (): Check[] => {
  const graph = joinPaths({
    roots: FOREST,
    childrenOf: (node) => node.children,
    isRef: (node) => !!text(node, 'goto'),
    targetAnchorOf: (node) => text(node, 'goto'),
    anchorOf: (node) => text(node, 'anchor'),
  });
  const pairs = graph.links.map((link) => `${link.from.id}>${link.to.id}${link.isBack ? '!' : ''}`).sort();
  const hub = FOREST[0]?.children[1]?.children[0];
  const e = FOREST[1]?.children[0]?.children[0]?.children[0];
  return [
    { label: 'join: one link per transition with a visible target', ok: JSON.stringify(pairs) === JSON.stringify(['b>a!', 'b>hub', 'e>hub']), detail: pairs.join(',') },
    { label: 'join: a transition without a target keeps its stub', ok: !graph.joined.has('lost') && graph.joined.has('b-out'), detail: [...graph.joined].join(',') },
    { label: 'join: the shared node is right of both sources', ok: !!hub && !!e && graph.columnOf(hub) > graph.columnOf(e), detail: `${hub ? graph.columnOf(hub) : -1} vs ${e ? graph.columnOf(e) : -1}` },
  ];
};

const scopeChecks = (): Check[] => {
  const entries = FOREST.flatMap((root) => {
    const list: { node: TreeNode; parent: TreeNode | null }[] = [];
    const walk = (node: TreeNode, parent: TreeNode | null) => {
      list.push({ node, parent });
      node.children.forEach((child) => walk(child, node));
    };
    walk(root, null);
    return list;
  });
  const isBoundary = (node: TreeNode) => node.data.scope === true;
  const focus = collectFocus({ entries, visibleChildren: (node) => node.children, id: 'a', isBoundary });
  const wide = collectFocus({ entries, visibleChildren: (node) => node.children, id: 'a' });
  const index = buildIndexEntries({ roots: FOREST, visibleChildren: (node) => node.children, indexOf: (node) => node.id, anchorOf: () => '', layout: { indent: 12, indentStep: 10, maxDepth: 5 }, isScopeStart: isBoundary });
  const bounds = { boundaries: new Set(['area']), exits: focus?.exits ?? new Set<string>() };
  const stateOf = (id: string) => {
    const entry = index.find((item) => item.id === id);
    return entry ? entryLayers(entry, 'a', new Set(), bounds).spot : 'missing';
  };
  const area = index.find((entry) => entry.id === 'area');
  return [
    { label: 'scope: the boundary is lit as an exit, its subtree is not', ok: !!focus && focus.lit.has('area') && focus.exits.has('area') && !focus.lit.has('hub') && focus.lit.has('b'), detail: JSON.stringify(focus && [...focus.lit]) },
    { label: 'scope: without a boundary the whole branch is lit', ok: !!wide && wide.lit.has('hub') && wide.lit.has('leaf'), detail: JSON.stringify(wide && [...wide.lit]) },
    { label: 'scope: index states in, exit and out', ok: stateOf('b') === 'in' && stateOf('area') === 'exit' && stateOf('hub') === 'out' && stateOf('a') === 'active', detail: ['b', 'area', 'hub'].map(stateOf).join(',') },
    { label: 'scope: a scope start opens a section at indent 0', ok: !!area && area.isSection && area.paddingLeft === 12, detail: JSON.stringify(area) },
  ];
};

const channelChecks = (): Check[] => {
  const obstacles = [{ left: 0, top: 100, right: 100, bottom: 160 }];
  return [
    { label: 'channel: a free preferred line is kept', ok: freeChannel(50, 0, 100, obstacles, 8) === 50 },
    { label: 'channel: a blocked line moves to the nearest free side', ok: freeChannel(110, 0, 100, obstacles, 8) === 92 && freeChannel(160, 0, 100, obstacles, 8) === 168 },
    { label: 'channel: boxes outside the run are ignored', ok: freeChannel(120, 200, 300, obstacles, 8) === 120 },
  ];
};

const LINK_KIND: KindDef = { id: 'screen', name: 'Screen', idField: 'id', fields: { name: { type: 'string' }, figma: { type: 'url' }, spec: { type: 'url' }, note: { type: 'string' } } };

const linkChecks = (): Check[] => {
  const links = linkFieldsOf(LINK_KIND, { name: 'A', figma: 'https://www.figma.com/design/x/y', spec: 'https://example.com/a', note: 'https://example.com/b' });
  const bad = linkFieldsOf(LINK_KIND, { figma: 'ftp://example.com', spec: '/relative' });
  return [
    { label: 'url: absolute http and https only', ok: isWebUrl('https://a.example/x') && isWebUrl('http://a.example') && !isWebUrl('ftp://a.example') && !isWebUrl('/x') && !isWebUrl(' https://a.example') },
    { label: 'url: link fields come from the kind, with the host and the design mark', ok: links.length === 2 && links[0]?.isDesign === true && links[0]?.host === 'figma.com' && links[1]?.host === 'example.com' && !links[1]?.isDesign && !bad.length, detail: JSON.stringify(links) },
  ];
};

const liftChecks = (): Check[] => {
  const ids = (nodes: TreeNode[]) => nodes.map((node) => node.id).join(',');
  const removed = new Set(['area', 'c']);
  const isOn = () => true;
  const planKept = (node: TreeNode) => !removed.has(node.id);
  const lifted = liftRoots({ roots: FOREST, isNodeOn: isOn, isKept: planKept, isPlanKept: planKept });
  const builtOnly = liftRoots({ roots: FOREST, isNodeOn: isOn, isKept: (node) => node.id !== 'area' && planKept(node), isPlanKept: () => true });
  const switchedOff = liftRoots({ roots: FOREST, isNodeOn: (node) => node.id !== 'area', isKept: planKept, isPlanKept: planKept });
  return [
    { label: 'lift: a kept node under a node the plan removes becomes a root where its ancestor stood', ok: ids(lifted.shownRoots) === 'a,hub,d,lost' && lifted.lifted.has('hub') && lifted.lifted.has('d') && !lifted.lifted.has('a'), detail: ids(lifted.shownRoots) },
    { label: 'lift: nothing is lifted under a node removed by the built filter', ok: ids(builtOnly.shownRoots) === 'a' && !builtOnly.lifted.size, detail: ids(builtOnly.shownRoots) },
    { label: 'lift: nothing is lifted under a node a switch turns off', ok: !switchedOff.lifted.has('hub'), detail: ids(switchedOff.shownRoots) },
    { label: 'lift: without a plan filter the roots are the included roots', ok: ids(liftRoots({ roots: FOREST, isNodeOn: isOn, isKept: planKept }).shownRoots) === 'a' },
  ];
};

export const main = async (): Promise<number> => {
  const checks = [...rankChecks(), ...graphChecks(), ...scopeChecks(), ...channelChecks(), ...linkChecks(), ...liftChecks()];
  for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
  const failed = checks.filter((check) => !check.ok).length;
  console.log(`CORE: ${checks.length - failed}/${checks.length}`);
  return failed ? 1 : 0;
};
