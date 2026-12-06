import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { settle } from '../tree-focus/page-helpers.mjs';

const TIMEOUT_MS = 10000;
const POLL_MS = 100;
const ONLY = '#bp-baseline-only';
const COUNT = '#bp-concepts .bp-baseline-count';
const MENU_ITEM = '.bp-menu [data-bp-action="built"]';
const row = (id) => `#bp-flow-index .bp-index-row:has([data-bp-entry="${id}"])`;
const node = (id) => `#bp-flows-layer .bp-node[data-node="${id}"]`;

const waitFor = async (read) => {
  const started = Date.now();
  while (Date.now() - started < TIMEOUT_MS) {
    if (await read()) return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return false;
};

const stepsDir = (projectDir) => join(projectDir, 'entities/step');

const builtFiles = async (projectDir) => {
  const names = (await readdir(stepsDir(projectDir))).filter((name) => name.endsWith('.md'));
  const texts = await Promise.all(names.map(async (name) => [name, await readFile(join(stepsDir(projectDir), name), 'utf8')]));
  return texts.filter(([, text]) => text.includes('state: built'));
};

const openPanel = async (page) => {
  await page.evaluate(() => window.blueprint.applyState({ panelOpen: true, conceptsOff: [], conceptStages: {}, currentOnly: false }));
  await page.waitForSelector(ONLY, { timeout: TIMEOUT_MS });
  await settle(page);
};

const someBuiltChecks = async (page) => {
  await openPanel(page);
  const count = await page.textContent(COUNT).catch(() => null);
  const before = await page.evaluate(() => document.querySelectorAll('#bp-flows-layer .bp-node').length);
  await page.click(ONLY);
  await settle(page);
  const on = await page.evaluate(
    ({ only }) => ({
      pressed: document.querySelector(only)?.getAttribute('aria-pressed'),
      toggle: document.querySelector('#bp-toggle-only-built')?.checked,
      locked: document.querySelector('#bp-toggle-only-built')?.disabled,
      title: document.querySelector('#bp-toggle-only-built')?.closest('label')?.getAttribute('title'),
      nodes: document.querySelectorAll('#bp-flows-layer .bp-node').length,
      unbuilt: [...document.querySelectorAll('#bp-flows-layer .bp-node')].filter((element) => !element.querySelector('.bp-built-mark')).length,
      built: document.querySelectorAll('#bp-flows-layer .bp-node .bp-built-mark').length,
    }),
    { only: ONLY },
  );
  await page.click(ONLY);
  await settle(page);
  const off = await page.evaluate(() => ({
    toggle: document.querySelector('#bp-toggle-only-built')?.checked,
    locked: document.querySelector('#bp-toggle-only-built')?.disabled,
    nodes: document.querySelectorAll('#bp-flows-layer .bp-node').length,
  }));
  return [
    { label: 'current state: the panel row counts what is built', ok: /^\d+ built$/.test(count ?? ''), detail: String(count) },
    {
      label: 'current state: Only shows what is built and locks the view toggle on',
      ok: on.pressed === 'true' && on.toggle === true && on.locked === true && !!on.title && on.built > 0 && on.nodes < before,
      detail: JSON.stringify({ ...on, before }),
    },
    { label: 'current state: Only off gives the toggle and the map back', ok: off.toggle === false && off.locked === false && off.nodes === before, detail: JSON.stringify({ ...off, before }) },
  ];
};

const nothingBuiltChecks = async (page, projectDir) => {
  const originals = await builtFiles(projectDir);
  for (const [name, text] of originals) await writeFile(join(stepsDir(projectDir), name), text.replace('state: built', 'state: planned'), 'utf8');
  const disabled = await waitFor(async () => (await page.getAttribute(ONLY, 'aria-disabled').catch(() => null)) === 'true');
  const state = await page.evaluate(
    ({ only, count }) => ({ title: document.querySelector(only)?.getAttribute('title') ?? '', count: document.querySelector(count)?.textContent }),
    { only: ONLY, count: COUNT },
  );
  await page.click(ONLY, { force: true });
  await settle(page);
  const stillOff = (await page.getAttribute(ONLY, 'aria-pressed')) === 'false';
  for (const [name, text] of originals) await writeFile(join(stepsDir(projectDir), name), text, 'utf8');
  await waitFor(async () => (await page.getAttribute(ONLY, 'aria-disabled').catch(() => 'true')) !== 'true');
  return [
    {
      label: 'current state: nothing built yet disables Only with a tooltip that says what to do',
      ok: disabled && stillOff && state.count === 'nothing built yet' && state.title.includes('map the code') && state.title.includes('state: built'),
      detail: JSON.stringify({ disabled, stillOff, ...state }),
    },
  ];
};

const rowMenuChecks = async (page, projectDir) => {
  const file = join(stepsDir(projectDir), 'login.md');
  await page.hover(row('login'));
  await page.click(`${row('login')} .bp-row-more`);
  const before = await page.getAttribute(MENU_ITEM, 'aria-checked');
  const title = await page.getAttribute(MENU_ITEM, 'title');
  await page.click(MENU_ITEM);
  const written = await waitFor(async () => (await readFile(file, 'utf8')).includes('state: built'));
  await page.waitForSelector(`${node('login')} .bp-built-mark`, { timeout: TIMEOUT_MS }).catch(() => null);
  const marked = !!(await page.$(`${node('login')} .bp-built-mark`));
  await page.hover(row('login'));
  await page.click(`${row('login')} .bp-row-more`);
  const after = await page.getAttribute(MENU_ITEM, 'aria-checked');
  await page.click(MENU_ITEM);
  const cleared = await waitFor(async () => !(await readFile(file, 'utf8')).includes('state:'));
  await page.keyboard.press('Escape');
  return [
    {
      label: 'row menu: Built sets state: built on the entity, the tooltip warns about evidence',
      ok: before === 'false' && written && marked && after === 'true' && !!title && title.includes('evidence'),
      detail: JSON.stringify({ before, written, marked, after, title }),
    },
    { label: 'row menu: Built again clears the state', ok: cleared },
  ];
};

export const currentChecks = async (page, projectDir) => [
  ...(await someBuiltChecks(page)),
  ...(await nothingBuiltChecks(page, projectDir)),
  ...(await rowMenuChecks(page, projectDir)),
];
