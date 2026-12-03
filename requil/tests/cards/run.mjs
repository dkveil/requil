import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runTypeScript } from '../../bin/run-ts.mjs';
import { launchBrowser, openPage } from '../parity/browser.mjs';
import { PARITY_DOCS_DIR } from '../parity/paths.mjs';
import { interactionChecks, themeCheck, wideCardCheck } from './board-checks.mjs';
import { startCardsServer } from './cards-server.mjs';
import { sanitizerChecks } from './sanitizer-checks.mjs';
import { unsafeTemplateCheck } from './unsafe-checks.mjs';

const suite = fileURLToPath(new URL('./cards-test.ts', import.meta.url));
const SCREENSHOT_DIR = process.env.CARDS_SCREENSHOTS ?? join(PARITY_DOCS_DIR, 'tool');
const THEMES = ['classic', 'minimal', 'minimal-dark'];

const shot = (name) => join(SCREENSHOT_DIR, `cards-${name}.png`);

const browserChecks = async (server) => {
  const { browser } = await launchBrowser();
  try {
    const { context, page, errors } = await openPage(browser);
    const checks = [];
    try {
      await page.goto(`${server.url}/?project=demo`);
      await page.waitForFunction(() => window.blueprint?.ready === true, null, { timeout: 30000 });
      checks.push(...(await sanitizerChecks(page)));
      for (const theme of THEMES) checks.push(await themeCheck({ page, errors, url: server.url, theme, screenshot: shot(`demo-${theme}`) }));
      checks.push(...(await interactionChecks({ page, errors, url: server.url })));
      checks.push(await wideCardCheck({ page, errors, url: server.url, projects: server.projects, screenshot: shot('demo-wide') }));
    } finally {
      await context.close();
    }
    checks.push(await unsafeTemplateCheck({ browser, openPage, url: server.url, screenshot: shot('unsafe') }));
    return checks;
  } finally {
    await browser.close();
  }
};

const run = async () => {
  await mkdir(SCREENSHOT_DIR, { recursive: true });
  const checks = [...(await runTypeScript(suite, []))];
  const server = await startCardsServer();
  try {
    checks.push(...(await browserChecks(server)));
  } finally {
    await server.close();
  }
  for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
  console.log(`screenshots: ${SCREENSHOT_DIR}`);
  const failed = checks.filter((check) => !check.ok).length;
  console.log(`RESULT: ${checks.length - failed}/${checks.length}`);
  return failed ? 1 : 0;
};

run().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
