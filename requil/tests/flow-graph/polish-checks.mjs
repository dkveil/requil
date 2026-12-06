import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { settle } from '../tree-focus/page-helpers.mjs';
import { openPlanDialog } from './area-checks.mjs';
import { FIXTURE_VIEW_ID } from './fixture-project.mjs';

const TIMEOUT_MS = 10000;
const DIALOG = '.bp-dialog.bp-area-plan';
const STEP_DIALOG = '.bp-dialog.bp-add-step';
const LONG_NAME = 'Account overview';
const row = (id) => `#bp-flow-index .bp-index-row:has([data-bp-entry="${id}"])`;

const withKeys = (text, pairs) => {
  const lines = text.split('\n');
  const end = lines.indexOf('---', 1);
  const keys = Object.keys(pairs);
  const kept = lines.filter((line, index) => !(index < end && keys.some((key) => line.startsWith(`${key}:`))));
  const close = kept.indexOf('---', 1);
  return [...kept.slice(0, close), ...Object.entries(pairs).map(([key, value]) => `${key}: ${value}`), ...kept.slice(close)].join('\n');
};

const LABELS = ['labels:', '  planDialog:', '    stage: Etap', '    submit: Zaplanuj', '    cancel: Anuluj', '  stepDialog:', '    submit: Dodaj', ''].join('\n');

const chipChecks = async (page, projectDir) => {
  const file = join(projectDir, 'entities/step/catalog.md');
  const original = await readFile(file, 'utf8');
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view, conceptsOff: [], conceptStages: {}, currentOnly: false }), FIXTURE_VIEW_ID);
  await writeFile(file, withKeys(original, { name: LONG_NAME, plannedBy: 'admin-area', temporary: 'true' }), 'utf8');
  await page.waitForSelector(`${row('catalog')} [data-bp-no-stage]`, { timeout: TIMEOUT_MS }).catch(() => null);
  await settle(page);
  const state = await page.evaluate((selector) => {
    const element = document.querySelector(selector);
    const label = element?.querySelector('[data-bp-entry]');
    const chip = element?.querySelector('.bp-concept-mark');
    const lineHeight = label ? parseFloat(getComputedStyle(label).lineHeight) : 0;
    const padding = label ? parseFloat(getComputedStyle(label).paddingTop) + parseFloat(getComputedStyle(label).paddingBottom) : 0;
    return {
      chip: chip?.querySelector('.bp-plan-stage')?.textContent,
      title: chip?.getAttribute('title'),
      lines: label ? Math.round((label.getBoundingClientRect().height - padding) / lineHeight) : 0,
      temporary: !!element?.querySelector('.bp-temp-chip'),
    };
  }, row('catalog'));
  await writeFile(file, original, 'utf8');
  return [
    { label: 'index chips: an area in no stage shows a quiet No stage chip with the concept in its tooltip', ok: state.chip === 'No stage' && !!state.title?.includes('Admin area'), detail: JSON.stringify(state) },
    { label: 'index chips: the label stays on one line next to two chips', ok: state.lines === 1 && state.temporary, detail: JSON.stringify(state) },
  ];
};

const labelChecks = async (page, projectDir) => {
  const file = join(projectDir, `views/${FIXTURE_VIEW_ID}.yaml`);
  const original = await readFile(file, 'utf8');
  await writeFile(file, `${original}${LABELS}`, 'utf8');
  await page.waitForTimeout(800);
  await settle(page);
  await openPlanDialog(page, 'login');
  const plan = await page.evaluate((dialog) => ({
    submit: document.querySelector(`${dialog} [type="submit"]`)?.textContent,
    cancel: document.querySelector(`${dialog} footer button[type="button"]:not(.bp-dialog-aside)`)?.textContent,
    stage: document.querySelector(`${dialog} #bp-area-stage-label`)?.textContent,
    concept: document.querySelector(`${dialog} #bp-area-concept-label`)?.textContent,
  }), DIALOG);
  await page.keyboard.press('Escape');
  await page.hover(row('login'));
  await page.click(`${row('login')} .bp-row-more`);
  await page.click('.bp-menu [data-bp-action="add-below"]');
  await page.waitForSelector(STEP_DIALOG, { timeout: TIMEOUT_MS });
  const step = await page.textContent(`${STEP_DIALOG} [type="submit"]`);
  await page.keyboard.press('Escape');
  await writeFile(file, original, 'utf8');
  await page.waitForTimeout(800);
  return [
    {
      label: 'labels: the plan dialog and the add step dialog take their texts from the view, with English defaults for the rest',
      ok: plan.submit === 'Zaplanuj' && plan.cancel === 'Anuluj' && plan.stage === 'Etap' && plan.concept === 'Concept' && step === 'Dodaj',
      detail: JSON.stringify({ plan, step }),
    },
  ];
};

export const polishChecks = async (page, projectDir) => [...(await chipChecks(page, projectDir)), ...(await labelChecks(page, projectDir))];
