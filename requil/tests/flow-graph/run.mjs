import { fileURLToPath } from 'node:url';
import { runTypeScript } from '../../bin/run-ts.mjs';
import { launchBrowser, openPage } from '../support/browser.mjs';
import { openTool } from '../tree-focus/page-helpers.mjs';
import { flowChecks } from './flow-checks.mjs';
import { startFlowServer } from './flow-server.mjs';

const coreSuite = fileURLToPath(new URL('./flow-graph-core.ts', import.meta.url));

const runBrowser = async () => {
  const server = await startFlowServer();
  const { browser } = await launchBrowser();
  try {
    const { page, errors } = await openPage(browser);
    await openTool(page, server.url, 'light');
    const checks = await flowChecks(page, server);
    checks.push({ label: 'no console errors', ok: errors.length === 0, detail: errors.slice(0, 3).join(' | ') });
    for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
    const failed = checks.filter((check) => !check.ok).length;
    console.log(`BROWSER: ${checks.length - failed}/${checks.length}`);
    return failed ? 1 : 0;
  } finally {
    await browser.close();
    await server.close();
  }
};

const run = async () => {
  const core = await runTypeScript(coreSuite, []);
  const browser = await runBrowser();
  console.log(core || browser ? 'RESULT: FAILED' : 'RESULT: OK');
  return core || browser;
};

run().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
