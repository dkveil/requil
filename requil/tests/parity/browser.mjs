import { chromium } from 'playwright';
import { VIEWPORT } from './paths.mjs';

const firstLine = (error) => String(error?.message ?? error).split('\n')[0];

export const launchBrowser = async ({ headed = false } = {}) => {
  try {
    const browser = await chromium.launch({ headless: !headed });
    return { browser, engine: `playwright chromium ${browser.version()}` };
  } catch (error) {
    const browser = await chromium.launch({ headless: !headed, channel: 'chrome' });
    return { browser, engine: `system chrome ${browser.version()} (fallback: ${firstLine(error)})` };
  }
};

export const openPage = async (browser, { initScript } = {}) => {
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  if (initScript) await context.addInitScript({ content: initScript });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${firstLine(error)}`));
  return { context, page, errors };
};
