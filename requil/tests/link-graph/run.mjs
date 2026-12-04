import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { runTypeScript } from '../../bin/run-ts.mjs';
import { launchBrowser, openPage } from '../support/browser.mjs';
import { SCREENSHOTS_DIR, TOOL_ROOT } from '../support/paths.mjs';
import { findFreePort } from '../views/views-server.mjs';
import { boardChecks } from './board-checks.mjs';
import { PROJECT_ID, writeProject, writeRegistry } from './fixture-project.mjs';
import { linksChecks } from './links-checks.mjs';
import { localGraphChecks } from './local-checks.mjs';
import { panelChecks } from './panel-checks.mjs';

const LOCALHOST = '127.0.0.1';
const REFUSED_WRITE_ERROR = 'status of 409 (Conflict)';
const layoutSuite = fileURLToPath(new URL('./layout-checks.ts', import.meta.url));
const labelSuite = fileURLToPath(new URL('./label-checks.ts', import.meta.url));

const startServer = async (registry) => {
  process.env.REQUIL_REGISTRY = registry;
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
  const root = await mkdtemp(join(tmpdir(), 'requil-link-graph-'));
  const projectsDir = join(root, 'projects');
  await mkdir(SCREENSHOTS_DIR, { recursive: true });
  try {
    const checks = [...(await runTypeScript(layoutSuite, [])), ...(await runTypeScript(labelSuite, []))];
    const dir = await writeProject(projectsDir);
    const server = await startServer(await writeRegistry(projectsDir, [PROJECT_ID]));
    const { browser } = await launchBrowser();
    try {
      const { context, page, errors } = await openPage(browser);
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: server.url });
      checks.push(...(await linksChecks(page, server.url, dir)));
      checks.push(...(await localGraphChecks(page, server.url)));
      checks.push(...(await boardChecks(page, server.url, dir)));
      checks.push(...(await panelChecks(page, server.url)));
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
    await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
};

run().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
