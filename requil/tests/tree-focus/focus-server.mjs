import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TOOL_ROOT } from '../support/paths.mjs';
import { findFreePort } from '../views/views-server.mjs';
import { writeFixtureProject } from './fixture-project.mjs';

const LOCALHOST = '127.0.0.1';

export const startFocusServer = async () => {
  const root = await mkdtemp(join(tmpdir(), 'requil-tree-focus-'));
  process.env.REQUIL_REGISTRY = await writeFixtureProject(join(root, 'projects'));
  const { createServer } = await import('vite');
  const port = await findFreePort();
  const server = await createServer({
    root: TOOL_ROOT,
    configFile: join(TOOL_ROOT, 'vite.config.ts'),
    logLevel: 'error',
    server: { port, strictPort: true, host: LOCALHOST },
  });
  await server.listen();
  return {
    url: `http://${LOCALHOST}:${port}`,
    close: async () => {
      await server.close();
      await rm(root, { recursive: true, force: true });
    },
  };
};
