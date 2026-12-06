import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { entrySelector, eyeSelector, reload, rowAttribute, settle, settleAnimation } from '../tree-focus/page-helpers.mjs';
import { TRANSITION_COUNT } from './fixture-project.mjs';
import { areaChecks } from './area-checks.mjs';
import { discoverChecks } from './discover-checks.mjs';
import { stepChecks } from './step-checks.mjs';
import { temporaryChecks } from './temporary-checks.mjs';
import { currentChecks } from './current-checks.mjs';
import { liftChecks } from './lift-checks.mjs';
import { stagesChecks } from './stages-checks.mjs';
import { polishChecks } from './polish-checks.mjs';
import { linkChecks } from './link-checks.mjs';
import { planChecks } from './plan-checks.mjs';
import { mapPanelChecks } from './map-panel-checks.mjs';
import { highlightChecks } from './highlight-checks.mjs';

const WRITE_TIMEOUT_MS = 10000;
const WRITE_POLL_MS = 100;

const readGraph = (page) =>
  page.evaluate(() => {
    const layer = document.querySelector('#bp-flows-layer');
    const links = [...(layer?.querySelectorAll('.bp-link') ?? [])].map((link) => ({
      from: link.getAttribute('data-from'),
      to: link.getAttribute('data-to'),
      via: link.getAttribute('data-via'),
      isBack: link.classList.contains('bp-back'),
      isOut: link.hasAttribute('data-bp-out'),
    }));
    const nodes = [...(layer?.querySelectorAll('.bp-diagram > .bp-node') ?? [])];
    const left = Object.fromEntries(nodes.map((node) => [node.getAttribute('data-node'), parseFloat(node.style.left)]));
    const stubs = nodes.filter((node) => node.hasAttribute('data-goto')).map((node) => node.getAttribute('data-node'));
    const out = nodes.filter((node) => node.hasAttribute('data-bp-out')).map((node) => node.getAttribute('data-node'));
    const exits = nodes.filter((node) => node.hasAttribute('data-bp-exit')).map((node) => node.getAttribute('data-node'));
    return { links, left, stubs, out, exits };
  });

const setSwitch = async (page, isOn) => {
  await page.evaluate((value) => window.blueprint.applyState({ switches: { beta: value } }), isOn);
  await settle(page);
};

const linkVia = (graph, via) => graph.links.find((link) => link.via === via);

const joinChecks = async (page) => {
  const graph = await readGraph(page);
  const vias = new Set(graph.links.map((link) => link.via));
  const checks = [
    { label: 'join: the toggle is on from anchors.draw: link', ok: await page.isChecked('#bp-toggle-join') },
    { label: 'join: no transition stubs, one edge per transition', ok: graph.stubs.length === 0 && graph.links.length === TRANSITION_COUNT && vias.size === TRANSITION_COUNT, detail: JSON.stringify(graph.links) },
    { label: 'join: the back link is marked', ok: !!linkVia(graph, 'to-login')?.isBack && !linkVia(graph, 'to-orders')?.isBack, detail: JSON.stringify(linkVia(graph, 'to-login')) },
    { label: 'join: the alias leads to its off target', ok: linkVia(graph, 'to-landing')?.to === 'orders', detail: JSON.stringify(linkVia(graph, 'to-landing')) },
    {
      label: 'rank: the converged node is right of every source',
      ok: ['dashboard', 'product', 'admin'].every((id) => graph.left.orders > graph.left[id]),
      detail: JSON.stringify(graph.left),
    },
  ];
  await setSwitch(page, true);
  const switched = await readGraph(page);
  checks.push({ label: 'join: the alias follows the switch', ok: linkVia(switched, 'to-landing')?.to === 'dashboard', detail: JSON.stringify(linkVia(switched, 'to-landing')) });
  await setSwitch(page, false);
  await page.click(eyeSelector('admin'));
  await settle(page);
  const hidden = await readGraph(page);
  checks.push({ label: 'join: a hidden subtree drops its links', ok: hidden.links.length === TRANSITION_COUNT - 1 && !linkVia(hidden, 'to-orders-admin'), detail: JSON.stringify(hidden.links) });
  await page.click('#bp-flow-index .bp-show-all');
  await settle(page);
  return checks;
};

const panelChecks = async (page) => {
  await page.click('#bp-zoom-fit');
  await settle(page);
  await page.click('#bp-flows-layer [data-node="orders"]');
  await settle(page);
  const hops = await page.$$eval('#bp-node-detail .bp-hop[data-via]', (buttons) => buttons.map((button) => button.getAttribute('data-hop')));
  await page.click('#bp-node-detail-close');
  await settle(page);
  return [{ label: 'panel: reached from lists the link sources', ok: ['dashboard', 'product', 'admin'].every((id) => hops.includes(id)), detail: hops.join(',') }];
};

const toggleChecks = async (page) => {
  await page.click('#bp-toggle-join');
  await settle(page);
  const off = await readGraph(page);
  const checks = [{ label: 'join off: stubs are back, no link edges', ok: off.stubs.length === TRANSITION_COUNT && off.links.length === 0, detail: off.stubs.join(',') }];
  await reload(page);
  const reloaded = await readGraph(page);
  checks.push({ label: 'join: the toggle persists across a reload', ok: !(await page.isChecked('#bp-toggle-join')) && reloaded.links.length === 0, detail: '' });
  await page.click('#bp-toggle-join');
  await settle(page);
  checks.push({ label: 'join on again: links return', ok: (await readGraph(page)).links.length === TRANSITION_COUNT });
  return checks;
};

const scopeChecks = async (page) => {
  await page.click(entrySelector('login'));
  await settleAnimation(page);
  const focus = await readGraph(page);
  const checks = [
    {
      label: 'scope: the boundary is lit as an exit, its subtree dimmed',
      ok: focus.exits.includes('panel') && !focus.out.includes('panel') && focus.out.includes('dashboard') && focus.out.includes('orders') && !focus.out.includes('reset'),
      detail: JSON.stringify({ exits: focus.exits, out: focus.out }),
    },
    {
      label: 'scope: index rows in, exit and out',
      ok: (await rowAttribute(page, 'reset', 'data-bp-spot')) === 'in' && (await rowAttribute(page, 'panel', 'data-bp-spot')) === 'exit' && (await rowAttribute(page, 'orders', 'data-bp-spot')) === 'out',
      detail: [await rowAttribute(page, 'reset', 'data-bp-spot'), await rowAttribute(page, 'panel', 'data-bp-spot'), await rowAttribute(page, 'orders', 'data-bp-spot')].join(','),
    },
    { label: 'scope: the back link inside the area stays lit', ok: linkVia(focus, 'to-login')?.isOut === false, detail: JSON.stringify(linkVia(focus, 'to-login')) },
  ];
  const widen = '#bp-flow-index .bp-index-row:has([data-bp-entry="login"]) .bp-widen';
  await page.click(widen);
  await settleAnimation(page);
  const wide = await readGraph(page);
  checks.push({
    label: 'scope: the widen button lights the whole branch',
    ok: (await page.getAttribute(widen, 'aria-pressed')) === 'true' && !wide.out.includes('orders') && (await rowAttribute(page, 'orders', 'data-bp-spot')) === 'in',
    detail: JSON.stringify(wide.out),
  });
  await page.click(widen);
  await settleAnimation(page);
  checks.push({ label: 'scope: the widen button narrows again', ok: (await readGraph(page)).out.includes('orders') });
  await page.keyboard.press('Escape');
  await settleAnimation(page);
  return checks;
};

const waitForFile = async (path, text) => {
  const started = Date.now();
  while (Date.now() - started < WRITE_TIMEOUT_MS) {
    const content = await readFile(path, 'utf8').catch(() => '');
    if (content.includes(text)) return true;
    await new Promise((resolve) => setTimeout(resolve, WRITE_POLL_MS));
  }
  return false;
};

const SCOPE_ITEM = '.bp-menu [data-bp-action="scope-start"]';

const markChecks = async (page, projectDir) => {
  const row = '#bp-flow-index .bp-index-row:has([data-bp-entry="catalog"])';
  await page.hover(row);
  await page.click(`${row} .bp-row-more`);
  const before = await page.getAttribute(SCOPE_ITEM, 'aria-checked');
  await page.click(SCOPE_ITEM);
  const written = await waitForFile(join(projectDir, 'entities/step/catalog.md'), 'scope: true');
  await page.waitForFunction((selector) => document.querySelector(selector)?.hasAttribute('data-bp-section'), row, { timeout: WRITE_TIMEOUT_MS }).catch(() => null);
  await page.hover(row);
  await page.click(`${row} .bp-row-more`);
  const after = await page.getAttribute(SCOPE_ITEM, 'aria-checked');
  await page.keyboard.press('Escape');
  return [
    { label: 'scope mark: the row menu item writes the field to the entity file', ok: before === 'false' && written, detail: String(before) },
    {
      label: 'scope mark: the row updates without a reload',
      ok: after === 'true' && (await rowAttribute(page, 'catalog', 'data-bp-section')) === '',
      detail: `${after} ${await rowAttribute(page, 'catalog', 'data-bp-section')}`,
    },
  ];
};

export const flowChecks = async (page, server) => [
  ...(await joinChecks(page)),
  ...(await panelChecks(page)),
  ...(await toggleChecks(page)),
  ...(await scopeChecks(page)),
  ...(await markChecks(page, server.projectDir)),
  ...(await linkChecks(page, server.projectDir)),
  ...(await areaChecks(page, server.projectDir)),
  ...(await planChecks(page, server.projectDir)),
  ...(await discoverChecks(page, server.projectDir)),
  ...(await stepChecks(page, server.projectDir)),
  ...(await temporaryChecks(page, server.projectDir)),
  ...(await currentChecks(page, server.projectDir)),
  ...(await liftChecks(page, server.projectDir)),
  ...(await stagesChecks(page, server.projectDir)),
  ...(await mapPanelChecks(page, server.projectDir)),
  ...(await highlightChecks(page, server.projectDir)),
  ...(await polishChecks(page, server.projectDir)),
];
