import { launchBrowser, openPage } from '../parity/browser.mjs';
import { FIXTURE_NODE_COUNT } from './fixture-project.mjs';
import { startFocusServer } from './focus-server.mjs';
import { minimalChecks } from './minimal-checks.mjs';
import { openTool } from './page-helpers.mjs';
import { referenceChecks } from './reference-checks.mjs';

const run = async () => {
  const server = await startFocusServer();
  const { browser } = await launchBrowser();
  try {
    const { page, errors } = await openPage(browser);
    await openTool(page, server.url, 'classic');
    const checks = [...(await referenceChecks(page, FIXTURE_NODE_COUNT))];
    await openTool(page, server.url, 'minimal');
    checks.push(...(await minimalChecks(page, FIXTURE_NODE_COUNT)));
    checks.push({ label: 'no console errors', ok: errors.length === 0, detail: errors.slice(0, 3).join(' | ') });
    for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
    const failed = checks.filter((check) => !check.ok).length;
    console.log(`RESULT: ${checks.length - failed}/${checks.length}`);
    return failed ? 1 : 0;
  } finally {
    await browser.close();
    await server.close();
  }
};

run().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
