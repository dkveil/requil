import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { settle } from '../tree-focus/page-helpers.mjs';
import { FIXTURE_PROJECT_ID, FIXTURE_VIEW_ID } from './fixture-project.mjs';

const TIMEOUT_MS = 10000;
const POLL_MS = 100;
const CONCEPT = 'admin-area';
const COMMENT = '# stages agreed with the team';
const SUMMARY = 'Admin screens first.';
const NOTES_ITEM = 'audit log stays read only';
const stage = (id) => `[data-bp-concept-doc="${CONCEPT}"] [data-bp-stage-doc="${id}"]`;

const waitFor = async (read) => {
  const started = Date.now();
  while (Date.now() - started < TIMEOUT_MS) {
    if (await read()) return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return false;
};

const starterChecks = async (page) => {
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view, conceptsOff: [], conceptStages: {}, currentOnly: false }), FIXTURE_VIEW_ID);
  await settle(page);
  await page.click('.bp-tab-add');
  const option = await page.$('.bp-menu [data-bp-view-type="stages"]');
  const disabled = option ? await option.getAttribute('aria-disabled') : null;
  await page.keyboard.press('Escape');
  const legendLink = await page.$('#bp-flow-legend [data-bp-action="add-stages-tab"]');
  return [
    { label: 'stages: the add view menu offers Stages', ok: !!option && disabled === 'false', detail: String(disabled) },
    { label: 'stages: the legend offers one Add a Stages tab link', ok: !!legendLink },
  ];
};

const createChecks = async (page, projectDir) => {
  await page.click('#bp-flow-legend [data-bp-action="add-stages-tab"]');
  await page.waitForSelector('.bp-stages-view', { timeout: TIMEOUT_MS }).catch(() => null);
  const file = join(projectDir, 'views/stages.yaml');
  const text = existsSync(file) ? await readFile(file, 'utf8') : '';
  const sections = await page.$$eval(`[data-bp-concept-doc="${CONCEPT}"] [data-bp-stage-doc]`, (items) => items.map((item) => item.getAttribute('data-bp-stage-doc')));
  return [
    { label: 'stages: the link creates the tab and opens it', ok: text.includes('type: stages') && !!(await page.$('.bp-stages-view')), detail: text },
    { label: 'stages: the concept shows its stages in order of work', ok: sections[0] === 'sprint-1' && sections[1] === 'sprint-2', detail: sections.join(',') },
  ];
};

const editChecks = async (page, projectDir) => {
  const conceptFile = join(projectDir, `concepts/${CONCEPT}.yaml`);
  await writeFile(conceptFile, `${COMMENT}\n${await readFile(conceptFile, 'utf8')}`, 'utf8');
  await page.waitForTimeout(600);
  await page.click(`${stage('sprint-1')} [data-bp-action="edit-summary"]`);
  await page.fill(`${stage('sprint-1')} [data-bp-editing="summary"] input`, SUMMARY);
  await page.keyboard.press('Enter');
  const summaryWritten = await waitFor(async () => (await readFile(conceptFile, 'utf8')).includes(`summary: ${SUMMARY}`));
  await page.waitForSelector(`${stage('sprint-1')} [data-bp-text="summary"]`, { timeout: TIMEOUT_MS }).catch(() => null);
  await page.click(`${stage('sprint-1')} [data-bp-action="edit-notes"]`);
  await page.fill(`${stage('sprint-1')} [data-bp-editing="notes"] textarea`, `Why this order:\n\n- ${NOTES_ITEM}\n- **reports** later`);
  await page.click(`${stage('sprint-1')} [data-bp-action="save-notes"]`);
  const notesWritten = await waitFor(async () => (await readFile(conceptFile, 'utf8')).includes(`- ${NOTES_ITEM}`));
  await page.waitForSelector(`${stage('sprint-1')} [data-bp-text="notes"] li`, { timeout: TIMEOUT_MS }).catch(() => null);
  const rendered = await page.$$eval(`${stage('sprint-1')} [data-bp-text="notes"] li`, (items) => items.map((item) => item.innerHTML));
  const text = await readFile(conceptFile, 'utf8');
  const brief = await page.evaluate(async ({ project, concept }) => (await (await fetch(`/api/projects/${project}/concepts/${concept}/brief?stage=sprint-1`)).json()).text, { project: FIXTURE_PROJECT_ID, concept: CONCEPT });
  return [
    { label: 'stages: summary edited in place is written to the concept file', ok: summaryWritten, detail: text },
    {
      label: 'stages: notes are written as a block, the comment stays, Markdown renders',
      ok: notesWritten && text.startsWith(COMMENT) && text.includes('notes: |') && rendered.some((item) => item.includes(NOTES_ITEM)) && rendered.some((item) => item.includes('<strong>')),
      detail: JSON.stringify({ text, rendered }),
    },
    { label: 'stages: the stage brief carries the notes', ok: typeof brief === 'string' && brief.includes('## Stage notes') && brief.includes(NOTES_ITEM), detail: String(brief).slice(0, 300) },
  ];
};

const linkChecks = async (page) => {
  const area = await page.$(`${stage('sprint-1')} [data-bp-area]`);
  const areaId = area ? await area.getAttribute('data-bp-area') : null;
  if (area) await area.click();
  const opened = await page.waitForSelector(`#bp-flow-index [data-bp-entry="${areaId}"][aria-pressed="true"]`, { timeout: TIMEOUT_MS }).then(() => true).catch(() => false);
  const viewId = await page.evaluate(() => document.querySelector('.bp-stages-view') == null);
  await page.evaluate(() => window.blueprint.applyState({ activeView: 'stages' }));
  await page.waitForSelector('.bp-stages-view', { timeout: TIMEOUT_MS });
  await page.click(`${stage('sprint-1')} [data-bp-action="show-map-after"]`);
  await page.waitForSelector('#bp-flow-index', { timeout: TIMEOUT_MS }).catch(() => null);
  await settle(page);
  const current = await page.getAttribute(`#bp-flow-legend [data-bp-plan-concept="${CONCEPT}"] li[data-bp-stage="sprint-1"]`, 'data-bp-current').catch(() => null);
  await page.evaluate(() => window.blueprint.applyState({ conceptStages: {} }));
  await settle(page);
  return [
    { label: 'stages: a planned area opens the tree focused on it', ok: !!areaId && opened && viewId, detail: String(areaId) },
    { label: 'stages: Show the map after this stage chooses the stage and opens the tree', ok: current === 'true', detail: String(current) },
  ];
};

export const stagesChecks = async (page, projectDir) => [
  ...(await starterChecks(page)),
  ...(await createChecks(page, projectDir)),
  ...(await editChecks(page, projectDir)),
  ...(await linkChecks(page)),
];
