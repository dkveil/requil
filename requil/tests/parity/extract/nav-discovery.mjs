import { clickDom, clickWorld, inPage } from '../interact.mjs';
import { ALL, sampleFor } from './plan.mjs';

export const NAV_SETUPS = {
  model: (saved) => ({ ...saved, tab: 'model', panelOpen: true }),
  migration: (saved) => ({ ...saved, tab: 'migration' }),
  compact: (saved) => ({ ...saved, tab: 'flows', indexOpen: true, cardMode: 'compact', focus: '' }),
  full: (saved) => ({ ...saved, tab: 'flows', indexOpen: true, cardMode: 'full', focus: '' }),
};

const PER_KIND = { fixed: 3, random: 1 };

const readValues = ({ selector, data }) => window.__parity.qa(selector).map((element) => element.dataset[data]).filter(Boolean);
const readPairs = ({ selector, inner, data }) => {
  const P = window.__parity;
  return P.qa(selector).flatMap((owner) => P.qa(inner, owner).map((element) => ({ node: owner.dataset.node, value: element.dataset[data] })));
};

const uniqueBy = (items, keyOf) => [...new Map(items.map((item) => [keyOf(item), item])).values()];
const pick = (plan, items) => sampleFor(plan, items, PER_KIND);
const dom = (selector) => ({ how: 'dom', selector });
const world = (selector) => ({ how: 'world', selector });

const discoverDetails = async (side, state, plan) => {
  await side.driver.applyState(NAV_SETUPS.model(state.saved));
  const ids = sampleFor(plan, [...new Set(await inPage(side, readValues, { selector: '#feature-list [data-details]', data: 'details' }))], { fixed: ALL, random: 8 });
  const tables = [];
  const nodes = [];
  for (const id of ids) {
    if (!(await clickDom(side, `#feature-list [data-details="${id}"]`))) continue;
    for (const table of await inPage(side, readValues, { selector: '#details [data-go-table]', data: 'goTable' })) tables.push({ id, table });
    for (const node of await inPage(side, readValues, { selector: '#details [data-go-node]', data: 'goNode' })) nodes.push({ id, node });
  }
  const open = (id) => dom(`#feature-list [data-details="${id}"]`);
  return [
    ...pick(plan, uniqueBy(tables, (item) => item.table)).map(({ id, table }) => ({ kind: 'details-go-table', setup: 'model', steps: [open(id), dom(`#details [data-go-table="${table}"]`)], target: { table } })),
    ...pick(plan, uniqueBy(nodes, (item) => item.node)).map(({ id, node }) => ({ kind: 'details-go-node', setup: 'model', steps: [open(id), dom(`#details [data-go-node="${node}"]`)], target: { node } })),
  ];
};

const discoverMigration = async (side, state, plan) => {
  await side.driver.applyState(NAV_SETUPS.migration(state.saved));
  const tables = [...new Set(await inPage(side, readValues, { selector: '#migration-layer [data-go-table]', data: 'goTable' }))];
  return pick(plan, tables).map((table) => ({ kind: 'migration-go-table', setup: 'migration', steps: [dom(`#migration-layer [data-go-table="${table}"]`)], target: { table } }));
};

const discoverCompact = async (side, state, plan) => {
  await side.driver.applyState(NAV_SETUPS.compact(state.saved));
  const refs = await inPage(side, readValues, { selector: '#flows-layer .node[data-goto]', data: 'node' });
  const nodes = sampleFor(plan, await inPage(side, readValues, { selector: '#flows-layer .node:not([data-goto])', data: 'node' }), { fixed: 12, random: 4 });
  const found = { table: [], goto: [], select: [] };
  for (const node of nodes) {
    if (!(await clickWorld(side, `#flows-layer .node[data-node="${node}"]`))) continue;
    for (const table of await inPage(side, readValues, { selector: '#node-detail [data-table]', data: 'table' })) found.table.push({ node, value: table });
    for (const anchor of await inPage(side, readValues, { selector: '#node-detail [data-goto]', data: 'goto' })) found.goto.push({ node, value: anchor });
    for (const id of await inPage(side, readValues, { selector: '#node-detail [data-select]', data: 'select' })) found.select.push({ node, value: id });
  }
  const openNode = (node) => world(`#flows-layer .node[data-node="${node}"]`);
  const fromDetail = (kind, attribute, items, target) => pick(plan, uniqueBy(items, (item) => item.value)).map(({ node, value }) => ({ kind, setup: 'compact', steps: [openNode(node), dom(`#node-detail [${attribute}="${value}"]`)], target: target(value) }));
  return [
    ...fromDetail('node-detail-table', 'data-table', found.table, (table) => ({ table })),
    ...fromDetail('node-detail-goto', 'data-goto', found.goto, () => ({})),
    ...fromDetail('node-detail-select', 'data-select', found.select, (node) => ({ node })),
    ...pick(plan, refs).map((node) => ({ kind: 'compact-goto', setup: 'compact', steps: [openNode(node)], target: {} })),
  ];
};

const discoverFull = async (side, state, plan) => {
  await side.driver.applyState(NAV_SETUPS.full(state.saved));
  const refs = await inPage(side, readValues, { selector: '#flows-layer .step.ref[data-node]', data: 'node' });
  const chips = await inPage(side, readPairs, { selector: '#flows-layer .step[data-node]', inner: '[data-table]', data: 'table' });
  return [
    ...pick(plan, refs).map((node) => ({ kind: 'full-goto', setup: 'full', steps: [world(`#flows-layer .step[data-node="${node}"]`)], target: {} })),
    ...pick(plan, uniqueBy(chips, (item) => item.value)).map(({ node, value }) => ({ kind: 'full-chip-table', setup: 'full', steps: [world(`#flows-layer .step[data-node="${node}"] [data-table="${value}"]`)], target: { table: value } })),
  ];
};

export const discoverNavActions = async (side, state, plan) => [
  ...(await discoverDetails(side, state, plan)),
  ...(await discoverMigration(side, state, plan)),
  ...(await discoverCompact(side, state, plan)),
  ...(await discoverFull(side, state, plan)),
];
