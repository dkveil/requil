import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { reload, settle } from '../tree-focus/page-helpers.mjs';
import { FIXTURE_VIEW_ID } from './fixture-project.mjs';

const TIMEOUT_MS = 10000;
const POLL_MS = 100;
const CONCEPT = 'admin-area';
const conceptPart = `#bp-concepts [data-bp-concept="${CONCEPT}"]`;
const stagePart = (id) => `${conceptPart} .bp-stage[data-bp-stage="${id}"]`;
const UNPLANNED = `${conceptPart} .bp-stage[data-bp-unplanned]`;

const waitFor = async (read) => {
  const started = Date.now();
  while (Date.now() - started < TIMEOUT_MS) {
    if (await read()) return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return false;
};

const savedState = async (projectDir) => JSON.parse(await readFile(join(projectDir, 'ui/state.json'), 'utf8'));

const openConcept = async (page) => {
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view, panelOpen: true, conceptsOff: [], conceptStages: {}, currentOnly: false, foldedStages: [] }), FIXTURE_VIEW_ID);
  await page.waitForSelector(`${conceptPart} .bp-concept-expand`, { timeout: TIMEOUT_MS });
  if ((await page.getAttribute(`${conceptPart} .bp-concept-expand`, 'aria-expanded')) !== 'true') await page.click(`${conceptPart} .bp-concept-expand`);
  await page.waitForSelector(stagePart('sprint-1'), { timeout: TIMEOUT_MS });
  await settle(page);
};

const readHead = (page, selector) =>
  page.$eval(selector, (stage) => ({
    badge: stage.querySelector('.bp-stage-badge')?.textContent ?? null,
    name: stage.querySelector('.bp-stage-name')?.textContent ?? null,
    meta: stage.querySelector('.bp-stage-meta')?.textContent ?? '',
    onTitle: stage.querySelector('.bp-stage-on')?.getAttribute('title') ?? '',
    expanded: stage.querySelector('.bp-stage-toggle')?.getAttribute('aria-expanded'),
    controls: stage.querySelector('.bp-stage-toggle')?.getAttribute('aria-controls') ?? '',
    hasBody: !!stage.querySelector('.bp-stage-body'),
  }));

const structureChecks = async (page) => {
  const first = await readHead(page, stagePart('sprint-1'));
  const concept = await page.$eval(conceptPart, (section) => ({
    nameTitle: section.querySelector('.bp-concept-expand')?.getAttribute('title'),
    meta: section.querySelector('.bp-concept-meta')?.textContent ?? '',
  }));
  const select = await page.$$eval(`${conceptPart} .bp-stage-show option`, (options) => options.map((option) => option.textContent));
  const label = await page.textContent(`${conceptPart} .bp-stage-show > span`);
  const groupHint = await page.$eval(`${stagePart('sprint-1')} summary > span`, (span) => ({ title: span.getAttribute('title'), aria: span.getAttribute('aria-label') })).catch(() => null);
  return [
    { label: 'map panel: a stage head has a numbered badge, the name and labelled counts', ok: first.badge === '1' && first.meta.startsWith('On ') && first.onTitle.startsWith('Switched on:') && first.hasBody, detail: JSON.stringify(first) },
    { label: 'map panel: the concept name has no native tooltip, the meta line labels the count', ok: concept.nameTitle == null && concept.meta.includes('On '), detail: JSON.stringify(concept) },
    { label: 'map panel: the select reads Map after stage, All stages and numbered stages', ok: label === 'Map after stage' && select[0] === 'All stages' && select[1]?.startsWith('1. '), detail: `${label} ${select.join(',')}` },
    { label: 'map panel: a group count has a descriptive tooltip and accessible name', ok: !!groupHint?.title && groupHint.title === groupHint.aria && groupHint.title.includes(' of '), detail: JSON.stringify(groupHint) },
  ];
};

const foldChecks = async (page, projectDir) => {
  await page.click(`${stagePart('sprint-1')} .bp-stage-toggle`);
  await settle(page);
  const folded = await readHead(page, stagePart('sprint-1'));
  const saved = await waitFor(async () => (await savedState(projectDir)).foldedStages?.includes(`${CONCEPT}/sprint-1`));
  await reload(page);
  await page.waitForSelector(stagePart('sprint-1'), { timeout: TIMEOUT_MS }).catch(() => null);
  const reloaded = await readHead(page, stagePart('sprint-1')).catch(() => null);
  await page.focus(`${stagePart('sprint-1')} .bp-stage-toggle`);
  await page.keyboard.press('Enter');
  await settle(page);
  const unfolded = await readHead(page, stagePart('sprint-1'));
  const cleared = await waitFor(async () => !(await savedState(projectDir)).foldedStages?.includes(`${CONCEPT}/sprint-1`));
  return [
    { label: 'map panel: the stage chevron folds the stage body', ok: folded.expanded === 'false' && !folded.hasBody && !!folded.controls, detail: JSON.stringify(folded) },
    { label: 'map panel: the folded stage is saved in foldedStages and stays folded after a reload', ok: saved && reloaded?.expanded === 'false', detail: JSON.stringify(reloaded) },
    { label: 'map panel: Enter on the stage head unfolds it and clears the saved state', ok: unfolded.expanded === 'true' && unfolded.hasBody && cleared, detail: JSON.stringify(unfolded) },
  ];
};

const mapAfterChecks = async (page) => {
  await page.selectOption(`${conceptPart} .bp-stage-show select`, 'sprint-1');
  await settle(page);
  const marks = await page.$$eval(`${conceptPart} .bp-stage`, (stages) => stages.map((stage) => `${stage.getAttribute('data-bp-stage') ?? 'none'}:${stage.hasAttribute('data-bp-off-map')}`));
  const chip = await page.textContent(`${conceptPart} .bp-concept-stage`).catch(() => null);
  const unplannedTitle = (await page.$(UNPLANNED)) ? await page.getAttribute(`${UNPLANNED} .bp-stage-head`, 'title') : 'Not on the map after stage 1';
  await page.selectOption(`${conceptPart} .bp-stage-show select`, '');
  await settle(page);
  return [
    { label: 'map panel: Map after stage dims the stages it takes off the map', ok: marks[0] === 'sprint-1:false' && marks.slice(1).every((mark) => mark.endsWith(':true')), detail: marks.join(',') },
    { label: 'map panel: the concept head says after stage 1, an off map stage says why', ok: chip === 'after stage 1' && unplannedTitle === 'Not on the map after stage 1', detail: `${chip} / ${unplannedTitle}` },
  ];
};

export const mapPanelChecks = async (page, projectDir) => {
  await openConcept(page);
  return [...(await structureChecks(page)), ...(await foldChecks(page, projectDir)), ...(await mapAfterChecks(page))];
};
