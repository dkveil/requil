import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const WAIT_MS = 8000;
const POLL_MS = 50;

export const check = (label, ok, detail = '') => ({ label, ok, detail });

export const readText = (dir, path) => (existsSync(join(dir, path)) ? readFileSync(join(dir, path), 'utf8') : null);

export const waitUntil = async (predicate) => {
  const end = Date.now() + WAIT_MS;
  while (Date.now() < end) {
    if (await predicate()) return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return !!(await predicate());
};

export const appears = (page, selector) => page.waitForSelector(selector, { timeout: WAIT_MS }).then(() => true, () => false);

export const disappears = (page, selector) => page.waitForSelector(selector, { state: 'detached', timeout: WAIT_MS }).then(() => true, () => false);

export const node = (address) => `.bp-lg-base .bp-lg-node[data-address="${address}"]`;

export const visibleAddresses = (page) =>
  page.evaluate(() => [...document.querySelectorAll('.bp-lg-base .bp-lg-node:not([data-off])')].map((item) => item.getAttribute('data-address')).sort());

export const allAddresses = (page) => page.evaluate(() => [...document.querySelectorAll('.bp-lg-base .bp-lg-node')].map((item) => item.getAttribute('data-address')).sort());

export const edgeSegments = (page) =>
  page.evaluate(() => [...document.querySelectorAll('.bp-lg-base .bp-lg-edges path')].reduce((sum, path) => sum + (path.getAttribute('d')?.match(/M/g)?.length ?? 0), 0));

export const viewState = (page, viewId) => page.evaluate((id) => window.blueprint.state.views[id] ?? {}, viewId);

export const activate = async (page, viewId) => {
  await page.evaluate((id) => window.blueprint.applyState({ activeView: id }), viewId);
};

export const centerOf = async (page, selector) => {
  const box = await page.locator(selector).first().boundingBox();
  return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : null;
};

export const dragBetween = async (page, from, to) => {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 12, from.y + 8, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
};

export const nodeCenter = (page, address, scope = '.bp-lg-base') =>
  page.evaluate(
    ({ target, root }) => {
      const shape = document.querySelector(`${root} .bp-lg-node[data-address="${target}"] .bp-lg-shape`);
      const box = shape?.getBoundingClientRect();
      return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null;
    },
    { target: address, root: scope },
  );

export const hoverNode = async (page, address, scope) => {
  const point = await nodeCenter(page, address, scope);
  if (point) await page.mouse.move(point.x, point.y);
};

export const clickNode = async (page, address, scope) => {
  const point = await nodeCenter(page, address, scope);
  if (point) await page.mouse.click(point.x, point.y);
};

export const dblclickNode = async (page, address, scope) => {
  const point = await nodeCenter(page, address, scope);
  if (point) await page.mouse.dblclick(point.x, point.y);
};
