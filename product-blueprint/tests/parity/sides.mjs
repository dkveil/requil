import { openPage } from './browser.mjs';
import { pageHelpersScript } from './extract/page-helpers.mjs';
import { REFERENCE_PREFIX, createReferenceDriver } from './reference-driver.mjs';
import { TOOL_PREFIX, createToolDriver } from './tool-driver.mjs';

const INJECTED_SHIFT_PX = 7;

const injectDifference = (shiftPx) => {
  const P = window.__parity;
  const card = P.q('#tables .table');
  if (!card) return;
  card.style.left = `${parseFloat(card.style.left) + shiftPx}px`;
  const title = P.q('header h2', card);
  if (title) title.textContent = `${title.textContent} (zmienione)`;
};

const withInjectedDifference = (driver, page) => ({
  ...driver,
  applyState: async (saved) => {
    await driver.applyState(saved);
    await page.evaluate(injectDifference, INJECTED_SHIFT_PX);
  },
});

const createSide = async (browser, label, prefix, makeDriver, { inject = false } = {}) => {
  const { context, page, errors } = await openPage(browser, { initScript: pageHelpersScript(prefix) });
  const base = makeDriver(page);
  const driver = inject ? withInjectedDifference(base, page) : base;
  await driver.open();
  return { label, page, context, errors, driver, prefix: driver.prefix, settle: driver.settle };
};

export const createReferenceSide = (browser, label, options) => createSide(browser, label, REFERENCE_PREFIX, (page) => createReferenceDriver(page), options);

export const createToolSide = (browser, label, url) => createSide(browser, label, TOOL_PREFIX, (page) => createToolDriver(page, { url }));
