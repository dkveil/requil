const OPEN_TIMEOUT_MS = 30000;
const ANIMATION_SETTLE_MS = 600;

export const settle = (page) => page.waitForFunction(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));

export const settleAnimation = async (page) => {
  await page.waitForTimeout(ANIMATION_SETTLE_MS);
  await settle(page);
};

export const openTool = async (page, url, theme) => {
  await page.goto(`${url}/?theme=${theme}`);
  await page.waitForFunction(() => window.blueprint?.ready === true, null, { timeout: OPEN_TIMEOUT_MS });
  await page.waitForSelector('#bp-flow-index', { timeout: OPEN_TIMEOUT_MS });
  await settle(page);
};

export const reload = async (page) => {
  await page.reload();
  await page.waitForFunction(() => window.blueprint?.ready === true, null, { timeout: OPEN_TIMEOUT_MS });
  await page.waitForSelector('#bp-flow-index', { timeout: OPEN_TIMEOUT_MS });
  await settle(page);
};

export const readDiagram = (page) =>
  page.evaluate(() => {
    const layer = document.querySelector('#bp-flows-layer');
    const nodes = [...(layer?.querySelectorAll('[data-node]') ?? [])];
    return {
      container: layer?.firstElementChild?.className ?? '',
      nodes: nodes.map((node) => node.getAttribute('data-node')),
      outside: nodes.filter((node) => node.hasAttribute('data-bp-out')).map((node) => node.getAttribute('data-node')),
      dimmed: layer?.querySelectorAll('[data-bp-out]').length ?? 0,
      transform: document.querySelector('#bp-world')?.style.transform ?? '',
    };
  });

export const readIndex = (page) =>
  page.evaluate(() => ({
    eyes: document.querySelectorAll('#bp-flow-index .bp-eye').length,
    rows: document.querySelectorAll('#bp-flow-index .bp-index-row').length,
    legendInList: document.querySelectorAll('#bp-flow-index .bp-list h3').length,
    legendIsland: !!document.querySelector('#bp-flow-legend'),
    modes: [...document.querySelectorAll('#bp-flow-index [data-mode]')].map((button) => button.getAttribute('data-mode')),
    allPressed: document.querySelector('#bp-flow-index [data-focus=""]')?.getAttribute('aria-pressed') ?? '',
    showAll: !!document.querySelector('#bp-flow-index .bp-show-all'),
  }));

export const entrySelector = (id) => `#bp-flow-index [data-bp-entry="${id}"]`;

export const eyeSelector = (id) => `#bp-flow-index .bp-index-row:has([data-bp-entry="${id}"]) .bp-eye`;

export const rowAttribute = (page, id, name) =>
  page.evaluate(({ id, name }) => document.querySelector(`#bp-flow-index [data-bp-entry="${id}"]`)?.parentElement?.getAttribute(name) ?? null, { id, name });

export const boxOf = (page, selector) =>
  page.evaluate((target) => {
    const element = document.querySelector(target);
    if (!element || element.hidden) return null;
    const rect = element.getBoundingClientRect();
    return { left: Math.round(rect.left), top: Math.round(rect.top), width: Math.round(rect.width), height: Math.round(rect.height) };
  }, selector);

export const isShown = (page, selector) =>
  page.evaluate((target) => {
    const element = document.querySelector(target);
    if (!element) return false;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
  }, selector);
