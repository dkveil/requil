import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const WAIT_MS = 8000;
export const POLL_MS = 50;
export const DIALOG = '.bp-create-dialog';
export const LINK_MENU = '.bp-link-menu';

export const check = (label, ok, detail = '') => ({ label, ok, detail });

export const readText = (dir, path) => (existsSync(join(dir, path)) ? readFileSync(join(dir, path), 'utf8') : null);

export const waitUntil = async (predicate) => {
  const end = Date.now() + WAIT_MS;
  while (Date.now() < end) {
    if (predicate()) return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return predicate();
};

export const appears = (page, selector) => page.waitForSelector(selector, { timeout: WAIT_MS }).then(() => true, () => false);

export const disappears = (page, selector) => page.waitForSelector(selector, { state: 'detached', timeout: WAIT_MS }).then(() => true, () => false);

export const linkOptions = (page) => page.evaluate((menu) => [...document.querySelectorAll(`${menu} [role=option]`)].map((option) => option.getAttribute('data-link')), LINK_MENU);

export const cardColumn = (page, id) => page.evaluate((cardId) => document.getElementById(`bp-kanban-card-task-${cardId}`)?.closest('.bp-kanban-column')?.getAttribute('data-column') ?? null, id);
