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

export const openPlanDialog = async (page, id) => {
  await openMenu(page, id);
  await page.click(menuItem('plan-area'));
  await page.waitForSelector(DIALOG, { timeout: TIMEOUT_MS });
  await settle(page);
};

const openProject = async (page, projectId) => {
  await page.evaluate((id) => window.blueprint.openProject(id), projectId);
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view }), FIXTURE_VIEW_ID);
  await page.waitForSelector('#bp-flow-index .bp-index-row', { timeout: TIMEOUT_MS });
  await settle(page);
};

export const summaryText = (page, key) => page.textContent(`${DIALOG} [data-bp-summary="${key}"]`).catch(() => '');

const openSwitchable = async (page) => {
  await page.click(`${DIALOG} [data-bp-action="switchable"]`);
  await page.waitForSelector(`${DIALOG} [data-bp-field="name"]`, { timeout: TIMEOUT_MS });
};

const closeDialog = (page) => page.click(`${DIALOG} footer button:has-text("Cancel")`);

const plainChecks = async (page) => {
  await openProject(page, PLAIN_PROJECT_ID);
  await openMenu(page, 'login');
  const plan = await page.$(menuItem('plan-area'));
  const scope = await page.$(menuItem('scope-start'));
  await page.keyboard.press('Escape');
  return [{ label: 'plan area: no menu item without switches.yaml or concepts, the scope item stays', ok: !plan && !!scope }];
};

const summaryChecks = async (page) => {
  await openPlanDialog(page, 'login');
  const focus = await page.evaluate(() => {
    const active = document.activeElement;
    return active instanceof HTMLInputElement ? `${active.type}:${active.value}` : (active?.tagName ?? '');
  });
  const concept = await page.inputValue(`${DIALOG} [data-bp-field="concept"]`);
  const placeholder = await page.getAttribute(`${DIALOG} [data-bp-field="concept-name"]`, 'placeholder');
  const steps = await summaryText(page, 'steps');
  const today = await summaryText(page, 'today');
  const closedFields = await page.$(`${DIALOG} .bp-editor-field`);
  await openSwitchable(page);
  const name = await page.inputValue(`${DIALOG} [data-bp-field="name"]`);
  const created = await summaryText(page, 'switch');
  const nested = await summaryText(page, 'nested');
  await closeDialog(page);
  return [
    { label: 'plan dialog: focus starts on the stage choice', ok: focus === 'radio:(no stage)', detail: focus },
    { label: 'plan dialog: without concepts it offers a new concept named after the entry', ok: concept === '(new concept)' && placeholder === 'Login', detail: `${concept} ${placeholder}` },
    { label: 'plan dialog: the summary counts the steps of the whole branch', ok: steps === '9 steps: “Login” and 8 below it.', detail: steps },
    { label: 'plan dialog: the summary says what the node inherits today', ok: today === 'Today: not planned.', detail: today },
    { label: 'plan dialog: no switch fields while the disclosure is closed', ok: !closedFields },
    { label: 'plan dialog: switchable disclosure names the switch after the entry', ok: name === 'Login' && created.includes('A new Switch “Login” (login)'), detail: `${name} ${created}` },
    { label: 'plan dialog: switchable disclosure warns about the nested scope', ok: nested === 'Hiding this concept also hides: Panel.', detail: nested },
  ];
};

const toggleFiles = async (projectDir) => (await readdir(join(projectDir, 'entities/toggle'))).sort().join(',');

const switchChecks = async (page, projectDir) => {
  await openPlanDialog(page, 'admin');
  await openSwitchable(page);
  await page.fill(`${DIALOG} [data-bp-field="name"]`, 'Admin area');
  await page.fill(`${DIALOG} [data-bp-field="concept-name"]`, 'Admin area');
  await page.click(`${DIALOG} [type="submit"]`);
  const written = await waitFor(async () => (await fileText(join(projectDir, 'concepts/admin-area.yaml'))).includes('- admin-area'));
  await page.waitForSelector(`${rowSelector('admin')} .bp-concept-mark`, { timeout: TIMEOUT_MS }).catch(() => null);
  const toggle = await fileText(join(projectDir, 'entities/toggle/admin-area.md'));
  const step = await fileText(join(projectDir, 'entities/step/admin.md'));
  const dot = await page.getAttribute(`${rowSelector('admin')} .bp-concept-mark`, 'aria-label').catch(() => null);
  const inherited = await page.$(`${rowSelector('audit')} .bp-concept-mark`);
  return [
    { label: 'switchable: the switch entity is written on by default', ok: toggle.includes('name: Admin area') && toggle.includes('default: true'), detail: toggle },
    { label: 'switchable: the condition is set on the first step, no plannedBy', ok: step.includes('when: admin-area') && !step.includes('plannedBy'), detail: step },
    { label: 'switchable: the concept file is written', ok: written },
    { label: 'switchable: the row shows the concept dot, the rows inside do not repeat it', ok: dot === 'Admin area' && !inherited, detail: String(dot) },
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
    { label: 'switchable: the dot reveals the concept in the concepts panel', ok: revealed },
    { label: 'switchable: hiding the new concept hides the area in the tree', ok: hidden && shown },
  ];
};

const reuseChecks = async (page, projectDir) => {
  const before = await toggleFiles(projectDir);
  await openPlanDialog(page, 'admin');
  const concept = await page.inputValue(`${DIALOG} [data-bp-field="concept"]`);
  await page.fill(`${DIALOG} [data-bp-field="stage-name"]`, 'Sprint 1');
  await openSwitchable(page);
  const reused = await summaryText(page, 'switch');
  await page.click(`${DIALOG} [type="submit"]`);
  const staged = await waitFor(async () => (await fileText(join(projectDir, 'concepts/admin-area.yaml'))).includes('sprint-1'));
  await page.waitForSelector(DIALOG, { state: 'detached', timeout: TIMEOUT_MS }).catch(() => null);
  return [
    { label: 'switchable: the only concept is preselected', ok: concept === 'admin-area', detail: concept },
    { label: 'switchable: an existing switch is reused in the summary', ok: reused.includes('already has the Switch “Admin area”'), detail: reused },
    { label: 'switchable: reusing a switch creates no entity and writes the stage', ok: staged && (await toggleFiles(projectDir)) === before, detail: await toggleFiles(projectDir) },
  ];
};

const plannedByChecks = async (page, projectDir) => {
  const before = await toggleFiles(projectDir);
  await openPlanDialog(page, 'catalog');
  const preselected = await page.isChecked(`${DIALOG} input[type="radio"][value="sprint-1"]`);
  const suggested = await page.inputValue(`${DIALOG} [data-bp-field="stage-name"]`);
  await page.fill(`${DIALOG} [data-bp-field="stage-name"]`, '');
  await page.press(`${DIALOG} [data-bp-field="stage-name"]`, 'Enter');
  const inlineError = await page.textContent(`${DIALOG} .bp-area-field-error`).catch(() => '');
  await page.fill(`${DIALOG} [data-bp-field="stage-name"]`, 'Sprint 2');
  const result = await summaryText(page, 'result');
  await page.press(`${DIALOG} [data-bp-field="stage-name"]`, 'Enter');
  const written = await waitFor(async () => (await fileText(join(projectDir, 'entities/step/catalog.md'))).includes('plannedBy: admin-area/sprint-2'));
  await page.waitForSelector(`${rowSelector('catalog')} .bp-concept-mark`, { timeout: TIMEOUT_MS }).catch(() => null);
  const concept = await fileText(join(projectDir, 'concepts/admin-area.yaml'));
  const stage = await page.textContent(`${rowSelector('catalog')} .bp-plan-stage`).catch(() => null);
  return [
    { label: 'plannedBy: the first stage is preselected and the next name is suggested', ok: preselected && suggested === 'Sprint 2', detail: `${preselected} ${suggested}` },
    { label: 'plannedBy: an empty new stage name is an inline error', ok: inlineError === 'The new stage needs a name.', detail: inlineError },
    { label: 'plannedBy: the summary states the result', ok: result === 'After: a new stage “Sprint 2” at the end of “Admin area”.', detail: result },
    { label: 'plannedBy: Enter writes plannedBy and the new stage, no switch', ok: written && concept.includes('sprint-2') && (await toggleFiles(projectDir)) === before, detail: concept },
    { label: 'plannedBy: the row shows the new stage', ok: stage === 'Sprint 2', detail: String(stage) },
  ];
};

export const areaChecks = async (page, projectDir) => {
  const plain = await plainChecks(page);
  await openProject(page, FIXTURE_PROJECT_ID);
  return [
    ...plain,
    ...(await summaryChecks(page)),
    ...(await switchChecks(page, projectDir)),
    ...(await revealChecks(page)),
    ...(await reuseChecks(page, projectDir)),
    ...(await plannedByChecks(page, projectDir)),
  ];
};
