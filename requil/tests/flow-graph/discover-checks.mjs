import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { TOOL_ROOT } from '../support/paths.mjs';
import { reload, settle } from '../tree-focus/page-helpers.mjs';
import { summaryText } from './area-checks.mjs';
import { FIXTURE_VIEW_ID } from './fixture-project.mjs';

const TIMEOUT_MS = 10000;
const AREA_DIALOG = '.bp-dialog.bp-area-plan';
const row = (id) => `#bp-flow-index .bp-index-row:has([data-bp-entry="${id}"])`;
const legendConcept = (id) => `#bp-flow-legend [data-bp-plan-concept="${id}"]`;

const cli = (...args) => spawnSync(process.execPath, [join(TOOL_ROOT, 'bin/requil.mjs'), ...args], { cwd: TOOL_ROOT, encoding: 'utf8' });

const closeArea = async (page) => {
  await page.click(`${AREA_DIALOG} footer button:has-text("Cancel")`);
  await page.waitForSelector(AREA_DIALOG, { state: 'detached', timeout: TIMEOUT_MS });
};

const chipChecks = async (page) => {
  await page.hover(row('catalog'));
  const chip = await page.evaluate((selector) => {
    const label = document.querySelector(`${selector} .bp-plan-stage`);
    return label ? { text: label.textContent, display: getComputedStyle(label).display } : null;
  }, row('catalog'));
  const inside = await page.$(`${row('product')} .bp-plan-stage`);
  return [{ label: 'index: the stage chip of an area start stays readable on hover, rows inside have none', ok: chip?.text === 'Sprint 2' && chip.display !== 'none' && !inside, detail: JSON.stringify(chip) }];
};

const legendChecks = async (page, projectDir) => {
  await page.click(`${legendConcept('admin-area')} [data-bp-action="plan-stages"]`);
  const opened = await page.waitForSelector('.bp-dialog.bp-stage-plan', { timeout: TIMEOUT_MS }).then(() => true).catch(() => false);
  await page.keyboard.press('Escape');
  const hintBefore = await page.$(`${legendConcept('admin-area')} .bp-plan-hint`);
  const created = cli('concept', 'area', projectDir, 'step/home', '--name', 'Later');
  await reload(page);
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view, legendOpen: true }), FIXTURE_VIEW_ID);
  const hint = await page.waitForSelector(`${legendConcept('later')} .bp-plan-hint`, { timeout: TIMEOUT_MS }).then((element) => element.textContent()).catch(() => '');
  return [
    { label: 'legend: the concept action opens the Plan stages dialog', ok: opened },
    { label: 'legend: a concept with nothing in a stage says how to start', ok: created.status === 0 && !hintBefore && hint.startsWith('To plan a branch'), detail: `${created.stderr} ${hint}` },
  ];
};

const panelChecks = async (page) => {
  await page.click('#bp-flows-layer .bp-node[data-node="product"]');
  await page.waitForSelector('#bp-node-detail [data-bp-plan-action]', { timeout: TIMEOUT_MS });
  const state = await page.getAttribute('#bp-node-detail [data-bp-plan-action]', 'data-bp-plan-action');
  const badge = await page.textContent('#bp-node-detail [data-bp-plan-action] .bp-plan-badge');
  await page.click('#bp-node-detail [data-bp-action="change-plan"]');
  await page.waitForSelector(AREA_DIALOG, { timeout: TIMEOUT_MS });
  const today = await summaryText(page, 'today');
  await closeArea(page);
  await page.click('#bp-node-detail-close');
  return [
    { label: 'node panel: an inherited stage with a Change action', ok: state === 'inherited' && badge === 'Sprint 2', detail: `${state} ${badge}` },
    { label: 'node panel: Change opens the plan dialog with what the node inherits', ok: today === 'Today: inherits “Sprint 2” of “Admin area” from “Catalog”.', detail: today },
  ];
};

const focusChecks = async (page) => {
  await page.click('#bp-flow-index [data-bp-entry="audit"]');
  await settle(page);
  const line = await page.textContent('#bp-flow-index .bp-focus-plan').catch(() => '');
  await page.click('#bp-flow-index [data-bp-action="plan-focused"]');
  const opened = await page.waitForSelector(AREA_DIALOG, { timeout: TIMEOUT_MS }).then(() => true).catch(() => false);
  await closeArea(page);
  await page.click('#bp-flow-index [data-bp-entry="audit"]');
  await settle(page);
  return [{ label: 'index: the focused entry shows its stage and a Plan button', ok: line.startsWith('Stage: Sprint 1') && opened, detail: line }];
};

export const discoverChecks = async (page, projectDir) => [...(await chipChecks(page)), ...(await panelChecks(page)), ...(await focusChecks(page)), ...(await legendChecks(page, projectDir))];
