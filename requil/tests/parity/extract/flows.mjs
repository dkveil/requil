import { clickDom, clickWorld, inPage } from '../interact.mjs';
import { ALL, planned, sampleFor } from './plan.mjs';

const MODES = ['compact', 'full'];
const FLOW_CARDS = '#flows-layer .node, #flows-layer .step';

const extractFlows = () => {
  const P = window.__parity;
  const layer = P.q('#flows-layer');
  const container = P.q('#flows-layer > .diagram') || P.q('#flows-layer > .tree');
  const within = (selector) => (container ? P.qa(selector, container) : []);
  const ownerOf = (element) => {
    let sibling = element.previousElementSibling;
    while (sibling && sibling.dataset.node == null) sibling = sibling.previousElementSibling;
    return sibling?.dataset.node ?? '?';
  };
  const attached = (selector, name) => within(selector).map((element) => ({ ...P.serialize(element), key: `${name}:${ownerOf(element)}` }));
  return {
    layer: layer ? { hidden: layer.hidden } : null,
    container: container ? { t: container.tagName.toLowerCase(), c: P.classesOf(container).join(' '), geo: { width: parseFloat(container.style.width) || 0, height: parseFloat(container.style.height) || 0 } } : null,
    headings: within(':scope > h1').map(P.serialize),
    nodes: within(':scope > [data-node]').map(P.serialize),
    thumbs: attached(':scope > .thumb', 'thumb'),
    apps: attached(':scope > .apps', 'apps'),
    edges: within(':scope > svg > g').map(P.serialize),
    index: P.serialize(P.q('#flow-index')),
    nodeDetail: P.serialize(P.q('#node-detail')),
    chrome: P.chrome(),
  };
};

const extractSelection = () => {
  const P = window.__parity;
  return {
    panel: P.serialize(P.q('#node-detail')),
    selected: P.qa('#flows-layer .node.sel').map((node) => node.dataset.node),
    highlighted: P.qa('#flows-layer .edge.hi').map((edge) => `${edge.dataset.from}>${edge.dataset.to}`),
    dimmed: !!P.q('#flows-layer .diagram.dim'),
    chrome: P.chrome(),
  };
};

const discoverFocus = () => window.__parity.qa('#flow-index [data-focus]').map((button) => button.dataset.focus);
const discoverNodes = () => window.__parity.qa('#flows-layer .node[data-node]:not([data-goto])').map((node) => node.dataset.node);
const extractIndex = () => window.__parity.serialize(window.__parity.q('#flow-index'));
const extractOverlaps = (selector) => window.__parity.overlapPairs(selector);

const flowsState = (state, extra) => ({ ...state.saved, tab: 'flows', indexOpen: true, ...extra });

const collectRenders = async ({ side, state, plan, want }) => {
  await side.driver.applyState(flowsState(state, {}));
  const renders = {};
  const overlaps = {};
  if (want.has('flows')) renders.initial = await inPage(side, extractFlows);
  const focusList = await planned(plan, 'flows.focus', async () => ['', ...(await inPage(side, discoverFocus)).filter(Boolean)]);
  for (const mode of MODES) {
    if (!(await clickDom(side, `#flow-index [data-mode="${mode}"]`))) {
      renders[mode] = { missing: `[data-mode="${mode}"]` };
      continue;
    }
    for (const focus of focusList) {
      const key = `${mode}|${focus || '*'}`;
      const found = await clickDom(side, `#flow-index [data-focus="${focus}"]`);
      if (want.has('flows')) renders[key] = found ? await inPage(side, extractFlows) : { missing: `[data-focus="${focus}"]` };
      if (want.has('overlaps')) overlaps[`flows ${key}`] = found ? await inPage(side, extractOverlaps, FLOW_CARDS) : [`missing focus ${focus}`];
    }
  }
  if (want.has('flows')) renders.indexCollapsed = (await clickDom(side, '#flow-index-toggle')) ? await inPage(side, extractIndex) : { missing: '#flow-index-toggle' };
  return { renders, overlaps };
};

const collectNodeDetail = async ({ side, state, plan }) => {
  await side.driver.applyState(flowsState(state, { cardMode: 'compact', focus: '' }));
  const nodes = await planned(plan, 'flows.nodeDetail', async () => sampleFor(plan, await inPage(side, discoverNodes), { fixed: ALL, random: 4 }));
  const result = {};
  for (const id of nodes) {
    const selector = `#flows-layer .node[data-node="${id}"]`;
    result[id] = (await clickWorld(side, selector)) ? await inPage(side, extractSelection) : { missing: selector };
  }
  return result;
};

export const collectFlows = async (context) => {
  const { renders, overlaps } = await collectRenders(context);
  if (!context.want.has('flows')) return { flows: null, overlaps };
  return { flows: { renders, nodeDetail: await collectNodeDetail(context) }, overlaps };
};
