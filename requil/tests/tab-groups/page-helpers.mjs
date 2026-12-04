import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const OPEN_TIMEOUT_MS = 30000;
const STEP_TIMEOUT_MS = 5000;

export const settle = (page) => page.waitForFunction(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));

export const openProject = async (page, url, projectId, theme) => {
  await page.goto(`${url}/?project=${projectId}&theme=${theme}`);
  await page.waitForFunction((id) => window.blueprint?.ready === true && window.blueprint.projectId === id, projectId, { timeout: OPEN_TIMEOUT_MS });
  await settle(page);
};

export const waitFor = (page, predicate, arg) =>
  page.waitForFunction(predicate, arg, { timeout: STEP_TIMEOUT_MS }).then(
    () => true,
    () => false,
  );

export const activeView = (page) => page.evaluate(() => window.blueprint?.state.activeView ?? null);

export const tabButtons = (page) =>
  page.$$eval('#bp-tabs [role=tab]', (buttons) => buttons.map((button) => ({ html: button.outerHTML, text: button.textContent ?? '', group: button.getAttribute('data-bp-group') })));

export const readView = (projects, projectId, viewId) => readFile(join(projects, projectId, 'views', `${viewId}.yaml`), 'utf8');

export const check = (label, ok, detail = '') => ({ label, ok: !!ok, detail });
