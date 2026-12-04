import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { launchBrowser, openPage } from '../support/browser.mjs';
import { SCREENSHOTS_DIR, TOOL_ROOT } from '../support/paths.mjs';
import { findFreePort } from '../views/views-server.mjs';
import { apiChecks } from './api-checks.mjs';
import { browserChecks } from './browser-checks.mjs';
import { cliChecks } from './cli-checks.mjs';
import { API_PROJECT_ID, FIXTURE_PROJECT_ID, registryOf, writeFixtureProjects, writeProject } from './fixture-project.mjs';

const LOCALHOST = '127.0.0.1';
const CLI_PROJECT_ID = 'docs-edit-cli';
const REFUSED_WRITE_ERROR = 'status of 409 (Conflict)';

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
  const root = await mkdtemp(join(tmpdir(), 'requil-docs-edit-'));
  const projectsDir = join(root, 'projects');
  await mkdir(SCREENSHOTS_DIR, { recursive: true });
  try {
    const [appDir, apiDir] = await writeFixtureProjects(projectsDir, [FIXTURE_PROJECT_ID, API_PROJECT_ID]);
    const cliDir = await writeProject(join(root, 'cli'), CLI_PROJECT_ID);
    const checks = cliChecks(cliDir);
    const server = await startServer(projectsDir);
    const { browser } = await launchBrowser();
    try {
      checks.push(...(await apiChecks(server.url, apiDir)));
      const { page, errors } = await openPage(browser);
      checks.push(...(await browserChecks(page, server.url, appDir)));
      const unexpected = errors.filter((error) => !error.includes(REFUSED_WRITE_ERROR));
      checks.push({ label: 'no console errors in the light and dark scheme (besides the refused write)', ok: unexpected.length === 0, detail: unexpected.slice(0, 3).join(' | ') });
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
