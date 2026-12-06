import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { settle } from '../tree-focus/page-helpers.mjs';
import { BOARD_VIEW_ID, FIXTURE_VIEW_ID } from './fixture-project.mjs';

const TIMEOUT_MS = 10000;
const POLL_MS = 100;
const CONCEPT = 'admin-area';
const FIRST = `${CONCEPT}/sprint-1`;
const SECOND = `${CONCEPT}/sprint-2`;
const panelLight = (stage) => `#bp-concepts [data-bp-concept="${CONCEPT}"] .bp-stage[data-bp-stage="${stage}"] .bp-stage-light`;
const legendLight = (stage) => `#bp-flow-legend [data-bp-plan-concept="${CONCEPT}"] li[data-bp-stage="${stage}"] .bp-stage-light`;
const CHIPS = '#bp-lit-stages .bp-lit-chip';

const waitFor = async (read) => {
  const started = Date.now();
  while (Date.now() - started < TIMEOUT_MS) {
    if (await read()) return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return false;
};

const savedLit = async (projectDir) => JSON.parse(await readFile(join(projectDir, 'ui/state.json'), 'utf8')).litStages ?? [];

const sameList = (left, right) => left.length === right.length && left.every((item, index) => item === right[index]);

const readMarks = (page, root) =>
  page.evaluate((selector) => {
    const layer = document.querySelector(selector);
    return { lit: layer?.querySelectorAll('[data-bp-stage-lit]').length ?? 0, dim: layer?.querySelectorAll('[data-bp-stage-dim]').length ?? 0 };
  }, root);

const show = async (page, patch) => {
  await page.evaluate((state) => window.blueprint.applyState({ panelOpen: true, conceptsOff: [], conceptStages: {}, currentOnly: false, openGroups: ['concept:admin-area'], ...state }), patch);
  await settle(page);
};

const panelChecks = async (page, projectDir) => {
  await show(page, { activeView: FIXTURE_VIEW_ID, litStages: [], views: { [FIXTURE_VIEW_ID]: { legendOpen: true, planMarks: true } } });
  await page.waitForSelector(panelLight('sprint-1'), { timeout: TIMEOUT_MS });
  const before = await readMarks(page, '#bp-flows-layer');
  await page.click(panelLight('sprint-1'));
  await settle(page);
  const pressed = await page.getAttribute(panelLight('sprint-1'), 'aria-pressed');
  const saved = await waitFor(async () => sameList(await savedLit(projectDir), [FIRST]));
  const tree = await readMarks(page, '#bp-flows-layer');
  const index = await readMarks(page, '#bp-flow-index');
  const legend = await page.getAttribute(legendLight('sprint-1'), 'aria-pressed').catch(() => null);
  const chips = await page.$$eval(CHIPS, (items) => items.map((item) => item.getAttribute('data-bp-address')));
  const feature = await page.evaluate(() => {
    const row = document.querySelector('#bp-concepts .bp-row[data-feature]');
    row?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    return !!row;
  });
  await settle(page);
  const hovered = await readMarks(page, '#bp-flows-layer');
  await page.evaluate(() => document.querySelector('#bp-concepts .bp-stage-head')?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })));
  await settle(page);
  const after = await readMarks(page, '#bp-flows-layer');
  return [
    { label: 'highlight: nothing is dimmed while no stage is lit', ok: before.lit === 0 && before.dim === 0, detail: JSON.stringify(before) },
    { label: 'highlight: the stage head toggle lights the stage and saves litStages', ok: pressed === 'true' && saved, detail: String(pressed) },
    { label: 'highlight: the tree lights the members and dims the rest, nodes and index rows', ok: tree.lit > 0 && tree.dim > 0 && index.lit > 0 && index.dim > 0, detail: JSON.stringify({ tree, index }) },
    { label: 'highlight: the legend row of the stage shows the pressed state', ok: legend === 'true', detail: String(legend) },
    { label: 'highlight: the top bar shows one chip for the lit stage', ok: sameList(chips, [FIRST]), detail: chips.join(',') },
    { label: 'highlight: hovering a feature row wins over the lit stage, leaving it brings the stage back', ok: !!feature && hovered.dim === 0 && after.dim === tree.dim, detail: JSON.stringify({ hovered, after }) },
  ];
};

const legendChecks = async (page, projectDir) => {
  await page.hover(`#bp-flow-legend [data-bp-plan-concept="${CONCEPT}"] li[data-bp-stage="sprint-2"]`);
  await page.click(legendLight('sprint-2'));
  await settle(page);
  const saved = await waitFor(async () => sameList(await savedLit(projectDir), [FIRST, SECOND]));
  const chips = await page.$$(CHIPS);
  const clear = await page.$('#bp-lit-stages [data-bp-action="clear-highlight"]');
  const panel = await page.getAttribute(panelLight('sprint-2'), 'aria-pressed');
  return [
    { label: 'highlight: the legend toggle lights a second stage (multi select)', ok: saved && panel === 'true', detail: String(panel) },
    { label: 'highlight: two chips and a Clear action in the top bar', ok: chips.length === 2 && !!clear },
  ];
};

const boardChecks = async (page) => {
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view, panelOpen: true, litStages: ['admin-area/sprint-1', 'admin-area/sprint-2'] }), BOARD_VIEW_ID);
  await page.waitForSelector('#bp-tables .bp-table', { timeout: TIMEOUT_MS });
  await settle(page);
  const cards = await readMarks(page, '#bp-tables');
  const edges = { ...(await readMarks(page, '#bp-edges')), total: await page.$$eval('#bp-edges > g', (items) => items.length) };
  const chips = await page.$$(CHIPS);
  return [
    { label: 'highlight: the board lights member cards and dims the others', ok: cards.lit > 0 && cards.dim > 0, detail: JSON.stringify(cards) },
    { label: 'highlight: the board dims the edges outside the lit stages (when the board has edges)', ok: edges.total === 0 || edges.dim > 0, detail: JSON.stringify(edges) },
    { label: 'highlight: the top bar chips stay visible in every view', ok: chips.length === 2 },
  ];
};

const stagesChecks = async (page) => {
  await page.evaluate(() => window.blueprint.applyState({ activeView: 'stages', panelOpen: true, litStages: ['admin-area/sprint-1', 'admin-area/sprint-2'] }));
  await page.waitForSelector('.bp-stages-view', { timeout: TIMEOUT_MS });
  await settle(page);
  const lit = await page.$$eval('[data-bp-stage-doc][data-bp-lit]', (items) => items.map((item) => item.getAttribute('data-bp-stage-doc')));
  await page.click('[data-bp-stage-doc="sprint-2"] .bp-stage-light');
  await settle(page);
  const after = await page.$$eval(CHIPS, (items) => items.map((item) => item.getAttribute('data-bp-address')));
  return [
    { label: 'highlight: the stages view gives a lit stage the accent', ok: lit.includes('sprint-1') && lit.includes('sprint-2'), detail: lit.join(',') },
    { label: 'highlight: the stages view toggle unlights its stage', ok: sameList(after, [FIRST]), detail: after.join(',') },
  ];
};

const clearChecks = async (page, projectDir) => {
  await page.click(`#bp-lit-stages .bp-lit-chip[data-bp-address="${FIRST}"] [data-bp-action="unlight-stage"]`);
  await settle(page);
  const removed = await waitFor(async () => (await savedLit(projectDir)).length === 0);
  const bar = await page.$('#bp-lit-stages');
  await page.evaluate(() => window.blueprint.applyState({ activeView: 'map', panelOpen: true, litStages: ['admin-area/sprint-1', 'admin-area/gone', 'admin-area/sprint-2'] }));
  await settle(page);
  const kept = await page.$$eval(CHIPS, (items) => items.map((item) => item.getAttribute('data-bp-address')));
  await page.click('#bp-lit-stages [data-bp-action="clear-highlight"]');
  await settle(page);
  const cleared = await waitFor(async () => !(await page.$('#bp-lit-stages')) && (await savedLit(projectDir)).length === 0);
  const marks = await readMarks(page, '#bp-flows-layer');
  return [
    { label: 'highlight: the chip remove button unlights from anywhere and the bar leaves', ok: removed && !bar, detail: String(removed) },
    { label: 'highlight: stale addresses are dropped when the state is loaded', ok: sameList(kept, [FIRST, SECOND]), detail: kept.join(',') },
    { label: 'highlight: Clear turns every highlight off and the tree is undimmed', ok: cleared && marks.dim === 0 && marks.lit === 0, detail: JSON.stringify(marks) },
  ];
};

const paletteChecks = async (page, projectDir) => {
  await page.keyboard.press('Control+K');
  await page.waitForSelector('.bp-palette input, [role="dialog"] input', { timeout: TIMEOUT_MS }).catch(() => null);
  await page.keyboard.type('Highlight in the whole app: Sprint 1');
  await settle(page);
  await page.keyboard.press('Enter');
  const lit = await waitFor(async () => sameList(await savedLit(projectDir), [FIRST]));
  await page.keyboard.press('Control+K');
  await page.keyboard.type('Clear highlight');
  await settle(page);
  await page.keyboard.press('Enter');
  const cleared = await waitFor(async () => (await savedLit(projectDir)).length === 0);
  return [{ label: 'highlight: the command palette lights a stage and clears the highlight', ok: lit && cleared, detail: JSON.stringify({ lit, cleared }) }];
};

export const highlightChecks = async (page, projectDir) => [
  ...(await panelChecks(page, projectDir)),
  ...(await legendChecks(page, projectDir)),
  ...(await boardChecks(page)),
  ...(await stagesChecks(page)),
  ...(await clearChecks(page, projectDir)),
  ...(await paletteChecks(page, projectDir)),
];
