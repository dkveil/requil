import { waitFrames } from './interact.mjs';
import { REFERENCE_URL } from './paths.mjs';

const STORAGE_KEY = 'db-playground-v5';
export const REFERENCE_PREFIX = '';
const SETTLE_FRAMES = 1;

const waitForApp = (page) => page.waitForFunction(() => !!window.dbPlayground && !!window.__parity);

export const createReferenceDriver = (page, { url = REFERENCE_URL } = {}) => {
  const settle = () => waitFrames(page, SETTLE_FRAMES);
  return {
    kind: 'reference',
    prefix: REFERENCE_PREFIX,
    settle,
    open: async () => {
      await page.goto(url);
      await waitForApp(page);
    },
    applyState: async (saved) => {
      await page.evaluate(({ key, value }) => {
        localStorage.clear();
        localStorage.setItem(key, value);
      }, { key: STORAGE_KEY, value: JSON.stringify(saved) });
      await page.reload({ waitUntil: 'load' });
      await waitForApp(page);
      await settle();
    },
    readSwitches: () => page.evaluate(() => ({ ...window.dbPlayground.state.features })),
    readSchema: () => page.evaluate(() => window.dbPlayground.schema),
  };
};
