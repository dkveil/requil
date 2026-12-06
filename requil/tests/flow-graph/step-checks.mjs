import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { TOOL_ROOT } from '../support/paths.mjs';
import { settle } from '../tree-focus/page-helpers.mjs';

const TIMEOUT_MS = 10000;
const POLL_MS = 100;
const STEP_DIALOG = '.bp-dialog.bp-add-step';
const LINK_DIALOG = '.bp-dialog.bp-add-transition';
const row = (id) => `#bp-flow-index .bp-index-row:has([data-bp-entry="${id}"])`;
const node = (id) => `#bp-flows-layer .bp-node[data-node="${id}"]`;

const cli = (...args) => spawnSync(process.execPath, [join(TOOL_ROOT, 'bin/requil.mjs'), ...args], { cwd: TOOL_ROOT, encoding: 'utf8' });

const waitFor = async (read) => {
  const started = Date.now();
  while (Date.now() - started < TIMEOUT_MS) {
    if (await read()) return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return false;
};

const stepFile = (projectDir, id) => readFile(join(projectDir, `entities/step/${id}.md`), 'utf8').catch(() => '');

const menuAction = async (page, id, action) => {
  await page.hover(row(id));
  await page.click(`${row(id)} .bp-row-more`);
  await page.waitForSelector('.bp-menu', { timeout: TIMEOUT_MS });
  await page.click(`.bp-menu [data-bp-action="${action}"]`);
};

const addStep = async (page, name) => {
  await page.waitForSelector(STEP_DIALOG, { timeout: TIMEOUT_MS });
  const focused = await page.evaluate(() => document.activeElement?.closest('[data-field]')?.getAttribute('data-field') ?? '');
  await page.fill(`${STEP_DIALOG} [data-field="name"] input`, name);
  await page.press(`${STEP_DIALOG} [data-field="name"] input`, 'Enter');
  await page.waitForSelector(STEP_DIALOG, { state: 'detached', timeout: TIMEOUT_MS }).catch(() => null);
  return focused;
};

const belowChecks = async (page, projectDir) => {
  await menuAction(page, 'catalog', 'add-below');
  const focused = await addStep(page, 'Search');
  const written = await waitFor(async () => existsSync(join(projectDir, 'entities/step/search.md')));
  const parent = await stepFile(projectDir, 'catalog');
  const selected = await page.waitForSelector(`${node('search')}.bp-sel`, { timeout: TIMEOUT_MS }).then(() => true).catch(() => false);
  return [
    { label: 'add step: the dialog asks for the title first', ok: focused === 'name', detail: focused },
    { label: 'add step below: a new entity appended to the parent children list in one write', ok: written && parent.includes('children: [product, search]'), detail: parent },
    { label: 'add step below: the new node is selected and in the index', ok: selected && !!(await page.$(row('search'))) },
  ];
};

const afterChecks = async (page, projectDir) => {
  await menuAction(page, 'product', 'add-after');
  await addStep(page, 'Compare');
  const parent = await waitFor(async () => (await stepFile(projectDir, 'catalog')).includes('children: [product, compare, search]'));
  await menuAction(page, 'admin', 'add-after');
  await addStep(page, 'Help');
  const order = await waitFor(async () => (await readFile(join(projectDir, 'entities/step/_order.yaml'), 'utf8')).includes('- admin\n- help\n'));
  await page.click('#bp-flow-index [data-bp-action="add-path"]');
  await addStep(page, 'Settings');
  const path = await waitFor(async () => existsSync(join(projectDir, 'entities/step/settings.md')));
  await page.waitForSelector(row('settings'), { timeout: TIMEOUT_MS }).catch(() => null);
  const isRoot = await page.evaluate(() => document.querySelector('#bp-flow-index .bp-index-row:has([data-bp-entry="settings"])')?.hasAttribute('data-bp-section') ?? false);
  return [
    { label: 'add step after: the sibling lands right after the node in the parent list', ok: parent, detail: await stepFile(projectDir, 'catalog') },
    { label: 'add step after a root: a new root right after it in _order.yaml', ok: order },
    { label: 'add a new path: a new root at the bottom of the index', ok: path && isRoot },
  ];
};

const transitionChecks = async (page, projectDir) => {
  await menuAction(page, 'search', 'add-transition');
  await page.waitForSelector(LINK_DIALOG, { timeout: TIMEOUT_MS });
  await page.fill(`${LINK_DIALOG} [data-bp-field="target-search"]`, 'Aud');
  const hint = await page.textContent(`${LINK_DIALOG} [data-bp-target="audit"] small`).catch(() => '');
  await page.press(`${LINK_DIALOG} [data-bp-field="target-search"]`, 'Enter');
  const audit = await waitFor(async () => (await stepFile(projectDir, 'audit')).includes('anchor: audit'));
  const search = await stepFile(projectDir, 'search');
  const match = /children:\s*(?:\[([\w-]+)\]|- ([\w-]+))/.exec(search);
  const childId = match?.[1] ?? match?.[2] ?? '';
  const transition = await stepFile(projectDir, childId);
  return [
    { label: 'add transition: a target without an anchor is offered with a note', ok: hint === 'gets an anchor', detail: hint },
    { label: 'add transition: the target gets a unique anchor', ok: audit, detail: await stepFile(projectDir, 'audit') },
    { label: 'add transition: a transition child points at the anchor', ok: !!childId && transition.includes('goto: audit'), detail: `${search} ${transition}` },
  ];
};

const deleteStep = async (page, projectDir, id) => {
  await menuAction(page, id, 'delete-step');
  await page.waitForSelector('.bp-dialog.bp-delete-dialog', { timeout: TIMEOUT_MS });
  const listed = await page.textContent('.bp-dialog.bp-delete-dialog [data-bp-listed-in]').catch(() => null);
  const submit = await page.textContent('.bp-dialog.bp-delete-dialog [type="submit"]');
  await page.click('.bp-dialog.bp-delete-dialog [type="submit"]');
  const removed = await waitFor(async () => !existsSync(join(projectDir, `entities/step/${id}.md`)));
  return { listed, submit, removed };
};

const deleteChecks = async (page, projectDir) => {
  const root = await deleteStep(page, projectDir, 'settings');
  const child = await deleteStep(page, projectDir, 'compare');
  const parent = await stepFile(projectDir, 'catalog');
  const check = cli('check', projectDir, '--no-write');
  return [
    { label: 'delete step: the row menu reuses the delete dialog', ok: root.removed },
    {
      label: 'delete step: the parent list is cleaned in the same write, the dialog says so and check reports nothing about it',
      ok: child.removed && parent.includes('children: [product, search]') && !!child.listed?.includes('Catalog') && child.submit === 'Delete' && !check.stdout.includes('compare'),
      detail: JSON.stringify({ child, parent, check: check.stdout.slice(-400) }),
    },
  ];
};

const cliChecks = async (projectDir) => {
  const under = cli('entity', 'new', projectDir, 'step', '--under', 'step/orders', '--set', 'name=Refund');
  const after = cli('entity', 'new', projectDir, 'step', '--after', 'step/refund', '--set', 'name=Invoice');
  const refused = cli('entity', 'new', projectDir, 'step', '--under', 'step/ghost', '--set', 'name=X');
  const orders = await stepFile(projectDir, 'orders');
  const removed = cli('entity', 'rm', projectDir, 'step/invoice');
  const cleaned = await stepFile(projectDir, 'orders');
  return [
    {
      label: 'entity rm removes the step from the parent children list',
      ok: removed.status === 0 && cleaned.includes('children: [order-detail, refund]') && removed.stdout.includes('removed from the children list of entities/step/orders.md'),
      detail: removed.stdout + removed.stderr + cleaned,
    },
    { label: 'entity new --under appends to the parent children', ok: under.status === 0 && after.status === 0 && orders.includes('children: [order-detail, refund, invoice]'), detail: `${under.stderr}${after.stderr}${orders}` },
    { label: 'entity new --under an unknown parent exits 1', ok: refused.status === 1 && refused.stderr.includes('there is no entity step/ghost'), detail: refused.stderr },
  ];
};

export const stepChecks = async (page, projectDir) => {
  await page.evaluate(() => window.blueprint.applyState({ cardMode: 'compact', spotlight: '' }));
  await settle(page);
  return [...(await belowChecks(page, projectDir)), ...(await afterChecks(page, projectDir)), ...(await transitionChecks(page, projectDir)), ...(await deleteChecks(page, projectDir)), ...(await cliChecks(projectDir))];
};
