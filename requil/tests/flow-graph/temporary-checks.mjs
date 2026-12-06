import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { TOOL_ROOT } from '../support/paths.mjs';
import { settle } from '../tree-focus/page-helpers.mjs';
import { openPlanDialog, summaryText } from './area-checks.mjs';

const TIMEOUT_MS = 10000;
const POLL_MS = 100;
const DIALOG = '.bp-dialog.bp-area-plan';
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

const dialogChecks = async (page, projectDir) => {
  await openPlanDialog(page, 'audit');
  await page.check(`${DIALOG} [data-bp-field="temporary"]`);
  const options = await page.$$eval(`${DIALOG} [data-bp-field="until"] option`, (items) => items.map((item) => item.value));
  await page.selectOption(`${DIALOG} [data-bp-field="until"]`, 'sprint-2');
  const summary = await summaryText(page, 'temporary');
  await page.click(`${DIALOG} [type="submit"]`);
  const written = await waitFor(async () => (await stepFile(projectDir, 'audit')).includes('temporary: admin-area/sprint-2'));
  return [
    { label: 'temporary: the until select offers the stages after the area stage', ok: options.join(',') === ',sprint-2', detail: options.join(',') },
    { label: 'temporary: the summary names the end stage', ok: summary === 'Temporary, removed in “Sprint 2”.', detail: summary },
    { label: 'temporary: the dialog writes temporary with the plan', ok: written && (await stepFile(projectDir, 'audit')).includes('plannedBy: admin-area/sprint-1'), detail: await stepFile(projectDir, 'audit') },
  ];
};

const markChecks = async (page) => {
  await page.waitForSelector(`${node('audit')}[data-bp-temp="start"]`, { timeout: TIMEOUT_MS }).catch(() => null);
  const state = await page.evaluate(
    ({ audit, auditRow }) => ({
      start: document.querySelector(audit)?.getAttribute('data-bp-temp'),
      chip: document.querySelector(`${audit} .bp-temp-chip`)?.textContent,
      outline: getComputedStyle(document.querySelector(audit) ?? document.body).outlineStyle,
      rowChip: document.querySelector(`${auditRow} .bp-temp-chip`)?.textContent,
      legend: document.querySelector('#bp-flow-legend [data-bp-temp-legend] [data-bp-temp-end="admin-area/sprint-2"]')?.textContent,
    }),
    { audit: node('audit'), auditRow: row('audit') },
  );
  return [
    {
      label: 'temporary: dashed mark and chip on the diagram, chip in the index, legend entry',
      ok: state.start === 'start' && state.chip === 'Temporary, until Sprint 2' && state.outline === 'dashed' && state.rowChip === 'Temporary' && state.legend === 'Temporary, until Sprint 21',
      detail: JSON.stringify(state),
    },
  ];
};

const mapAfterChecks = async (page) => {
  const shownAfter = async (stage) => {
    await page.evaluate((stageId) => window.blueprint.applyState({ conceptStages: stageId ? { 'admin-area': stageId } : {} }), stage);
    await settle(page);
    return !!(await page.$(node('audit')));
  };
  const afterFirst = await shownAfter('sprint-1');
  const afterSecond = await shownAfter('sprint-2');
  const all = await shownAfter('');
  return [{ label: 'temporary: gone after its end stage, shown before it and with All', ok: afterFirst && !afterSecond && all, detail: JSON.stringify({ afterFirst, afterSecond, all }) }];
};

const toggleChecks = async (page, projectDir) => {
  const toggle = async () => {
    await page.hover(row('orders'));
    await page.click(`${row('orders')} .bp-row-more`);
    await page.click('.bp-menu [data-bp-action="temporary"]');
  };
  await toggle();
  const on = await waitFor(async () => (await stepFile(projectDir, 'orders')).includes('temporary: true'));
  await page.waitForSelector(`${node('orders')}[data-bp-temp]`, { timeout: TIMEOUT_MS }).catch(() => null);
  await toggle();
  const off = await waitFor(async () => !(await stepFile(projectDir, 'orders')).includes('temporary'));
  return [{ label: 'temporary: the row menu item toggles temporary: true', ok: on && off }];
};

const cliChecks = async (projectDir) => {
  const set = cli('entity', 'set', projectDir, 'step/order-detail', '--set', 'temporary=true');
  const file = await stepFile(projectDir, 'order-detail');
  const first = cli('concept', projectDir, 'admin-area', '--stage', 'sprint-1').stdout;
  const second = cli('concept', projectDir, 'admin-area', '--stage', 'sprint-2').stdout;
  const unset = cli('entity', 'set', projectDir, 'step/order-detail', '--unset', 'temporary');
  return [
    { label: 'temporary: entity set writes a boolean', ok: set.status === 0 && file.includes('temporary: true') && unset.status === 0, detail: `${set.stderr}${file}` },
    { label: 'stage brief: a temporary area starting in the stage', ok: first.includes('## Temporary areas') && first.includes('Audit (`step/audit`): build as a stop gap, removed in Sprint 2'), detail: first.slice(-600) },
    { label: 'stage brief: a temporary area ending in the stage', ok: second.includes('Audit (`step/audit`): remove in this stage'), detail: second.slice(-600) },
    { label: 'stage brief: areas planned with plannedBy', ok: second.includes('## Planned areas') && second.includes('Catalog (`step/catalog`)'), detail: second.slice(-800) },
  ];
};

export const temporaryChecks = async (page, projectDir) => [...(await dialogChecks(page, projectDir)), ...(await markChecks(page)), ...(await mapAfterChecks(page)), ...(await toggleChecks(page, projectDir)), ...(await cliChecks(projectDir))];
