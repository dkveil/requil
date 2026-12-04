import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runTypeScript } from '../../bin/run-ts.mjs';
import { launchBrowser, openPage } from '../support/browser.mjs';
import { TOOL_ROOT } from '../support/paths.mjs';
import { findFreePort } from '../views/views-server.mjs';
import { browserChecks } from './browser-checks.mjs';
import { cliChecks } from './cli-checks.mjs';
import { registryOf, writeFixtureProject } from './fixture-project.mjs';

const LOCALHOST = '127.0.0.1';

const coreChecks = async (root) => {
  const resultFile = join(root, 'core-checks.json');
  await runTypeScript(join(TOOL_ROOT, 'tests/docs-core/core-checks.ts'), [resultFile]);
  return JSON.parse(await readFile(resultFile, 'utf8'));
};

const startServer = async (projectsDir) => {
  process.env.REQUIL_REGISTRY = registryOf(projectsDir);
  const { createServer } = await import('vite');
  const port = await findFreePort();
  const server = await createServer({
    root: TOOL_ROOT,
    configFile: join(TOOL_ROOT, 'vite.config.ts'),
    logLevel: 'error',
    server: { port, strictPort: true, host: LOCALHOST },
  });
  await server.listen();
  return { url: `http://${LOCALHOST}:${port}`, close: () => server.close() };
};

const run = async () => {
  const root = await mkdtemp(join(tmpdir(), 'requil-docs-core-'));
  const projectsDir = join(root, 'projects');
  try {
    const projectDir = await writeFixtureProject(projectsDir);
    const checks = [...(await coreChecks(root)), ...cliChecks(projectDir)];
    const server = await startServer(projectsDir);
    const { browser } = await launchBrowser();
    try {
      const { page, errors } = await openPage(browser);
      checks.push(...(await browserChecks(page, server.url)));
      checks.push({ label: 'no console errors in the light and dark scheme', ok: errors.length === 0, detail: errors.slice(0, 3).join(' | ') });
    } finally {
      await browser.close();
      await server.close();
    }
    for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
    const failed = checks.filter((check) => !check.ok).length;
    console.log(`RESULT: ${checks.length - failed}/${checks.length}`);
    return failed ? 1 : 0;
  } finally {
    await rm(root, { recursive: true, force: true });
  }
};

run().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
