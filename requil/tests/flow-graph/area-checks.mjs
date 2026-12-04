import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { settle } from '../tree-focus/page-helpers.mjs';
import { FIXTURE_PROJECT_ID, FIXTURE_VIEW_ID, PLAIN_PROJECT_ID } from './fixture-project.mjs';

const TIMEOUT_MS = 10000;
const POLL_MS = 100;
const DIALOG = '.bp-dialog.bp-area-plan';
const rowSelector = (id) => `#bp-flow-index .bp-index-row:has([data-bp-entry="${id}"])`;
const menuItem = (action) => `.bp-menu [data-bp-action="${action}"]`;

const waitFor = async (read) => {
  const started = Date.now();
  while (Date.now() - started < TIMEOUT_MS) {
    if (await read()) return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return false;
};

const fileText = (path) => readFile(path, 'utf8').catch(() => '');

const openMenu = async (page, id) => {
  await page.hover(rowSelector(id));
  await page.click(`${rowSelector(id)} .bp-row-more`);
  await page.waitForSelector('.bp-menu', { timeout: TIMEOUT_MS });
};

const openProject = async (page, projectId) => {
  await page.evaluate((id) => window.blueprint.openProject(id), projectId);
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view }), FIXTURE_VIEW_ID);
  await page.waitForSelector('#bp-flow-index .bp-index-row', { timeout: TIMEOUT_MS });
  await settle(page);
};

const summaryText = (page, key) => page.textContent(`${DIALOG} [data-bp-summary="${key}"]`).catch(() => '');

const plainChecks = async (page) => {
  await openProject(page, PLAIN_PROJECT_ID);
  await openMenu(page, 'login');
  const plan = await page.$(menuItem('plan-area'));
  const scope = await page.$(menuItem('scope-start'));
  await page.keyboard.press('Escape');
  return [{ label: 'plan area: no menu item without switches.yaml, the scope item stays', ok: !plan && !!scope }];
};

const summaryChecks = async (page) => {
  await openMenu(page, 'login');
  await page.click(menuItem('plan-area'));
  await page.waitForSelector(DIALOG, { timeout: TIMEOUT_MS });
  const name = await page.inputValue(`${DIALOG} [data-bp-field="name"]`);
  const steps = await summaryText(page, 'steps');
  const created = await summaryText(page, 'switch');
  const nested = await summaryText(page, 'nested');
  const target = await summaryText(page, 'target');
  await page.click(`${DIALOG} footer button[type="button"]`);
  return [
    { label: 'plan area: the name is the entry label', ok: name === 'Login', detail: name },
    { label: 'plan area: the summary counts the steps up to the nested scope', ok: steps.startsWith('4 steps'), detail: steps },
    { label: 'plan area: the summary says a new switch is created', ok: created.includes('A new Switch “Login” (login)'), detail: created },
    { label: 'plan area: the nested area warning names it', ok: nested === 'Hiding this concept also hides: Panel.', detail: nested },
    { label: 'plan area: the summary states the target', ok: target === 'Goes into a new concept “Login”, in no stage.', detail: target },
  ];
};

const toggleFiles = async (projectDir) => (await readdir(join(projectDir, 'entities/toggle'))).sort().join(',');

const createChecks = async (page, projectDir) => {
  await openMenu(page, 'admin');
  await page.click(menuItem('plan-area'));
  await page.waitForSelector(DIALOG, { timeout: TIMEOUT_MS });
  await page.fill(`${DIALOG} [data-bp-field="name"]`, 'Admin area');
  await page.click(`${DIALOG} [type="submit"]`);
  const written = await waitFor(async () => (await fileText(join(projectDir, 'concepts/admin-area.yaml'))).includes('- admin-area'));
  await page.waitForSelector(`${rowSelector('admin')} .bp-concept-mark`, { timeout: TIMEOUT_MS }).catch(() => null);
  const toggle = await fileText(join(projectDir, 'entities/toggle/admin-area.md'));
  const step = await fileText(join(projectDir, 'entities/step/admin.md'));
  const dot = await page.getAttribute(`${rowSelector('admin')} .bp-concept-mark`, 'aria-label').catch(() => null);
  const inherited = await page.$(`${rowSelector('audit')} .bp-concept-mark`);
  return [
    { label: 'plan area: the switch entity is written on by default', ok: toggle.includes('name: Admin area') && toggle.includes('default: true'), detail: toggle },
    { label: 'plan area: the condition is set on the first step', ok: step.includes('when: admin-area'), detail: step },
    { label: 'plan area: the concept file is written', ok: written },
    { label: 'plan area: the row shows the concept dot, the rows inside do not repeat it', ok: dot === 'Admin area' && !inherited, detail: String(dot) },
  ];
};

const revealChecks = async (page) => {
  await page.click(`${rowSelector('admin')} .bp-concept-mark`);
  const revealed = await page.waitForSelector('#bp-concepts [data-bp-concept="admin-area"]', { state: 'visible', timeout: TIMEOUT_MS }).then(() => true).catch(() => false);
  await page.evaluate(() => window.blueprint.applyState({ conceptsOff: ['admin-area'] }));
  await settle(page);
  const hidden = await page.evaluate(() => ['admin', 'audit', 'to-orders-admin'].every((id) => !document.querySelector(`#bp-flows-layer .bp-node[data-node="${id}"]`)));
  await page.evaluate(() => window.blueprint.applyState({ conceptsOff: [] }));
  await settle(page);
  const shown = await page.evaluate(() => !!document.querySelector('#bp-flows-layer .bp-node[data-node="admin"]'));
  return [
    { label: 'plan area: the dot reveals the concept in the concepts panel', ok: revealed },
    { label: 'plan area: hiding the new concept hides the area in the tree', ok: hidden && shown },
  ];
};

const reuseChecks = async (page, projectDir) => {
  const before = await toggleFiles(projectDir);
  await openMenu(page, 'admin');
  await page.click(menuItem('plan-area'));
  await page.waitForSelector(DIALOG, { timeout: TIMEOUT_MS });
  const reused = await summaryText(page, 'switch');
  await page.selectOption(`${DIALOG} [data-bp-field="concept"]`, 'admin-area');
  await page.selectOption(`${DIALOG} [data-bp-field="stage"]`, '(new stage)');
  await page.fill(`${DIALOG} [data-bp-field="stage-name"]`, 'Sprint 1');
  const target = await summaryText(page, 'target');
  await page.click(`${DIALOG} [type="submit"]`);
  const staged = await waitFor(async () => (await fileText(join(projectDir, 'concepts/admin-area.yaml'))).includes('sprint-1'));
  await page.waitForSelector(DIALOG, { state: 'detached', timeout: TIMEOUT_MS }).catch(() => null);
  return [
    { label: 'plan area: an existing switch is reused in the summary', ok: reused.includes('already has the Switch “Admin area”'), detail: reused },
    { label: 'plan area: an existing concept and a new stage in the summary', ok: target === 'Goes into concept “Admin area”, a new stage at the end “Sprint 1”.', detail: target },
    { label: 'plan area: reusing a switch creates no entity and writes the stage', ok: staged && (await toggleFiles(projectDir)) === before, detail: await toggleFiles(projectDir) },
  ];
};

export const areaChecks = async (page, projectDir) => {
  const plain = await plainChecks(page);
  await openProject(page, FIXTURE_PROJECT_ID);
  return [...plain, ...(await summaryChecks(page)), ...(await createChecks(page, projectDir)), ...(await revealChecks(page)), ...(await reuseChecks(page, projectDir))];
};
