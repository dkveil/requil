import { mkdtemp, rm } from 'node:fs/promises';
import { createServer as createNetServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TOOL_ROOT } from '../support/paths.mjs';
import { copyWorkspace } from '../support/tool-server.mjs';
import { writeMinimalProject } from './minimal-project.mjs';

const LOCALHOST = '127.0.0.1';

export const findFreePort = () =>
  new Promise((resolve, reject) => {
    const server = createNetServer();
    server.once('error', reject);
    server.listen(0, LOCALHOST, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

export const startViewsServer = async () => {
  const root = await mkdtemp(join(tmpdir(), 'requil-views-'));
  const projects = join(root, 'projects');
  const registry = await copyWorkspace(projects);
  await writeMinimalProject(projects, registry);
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
  return {
    url: `http://${LOCALHOST}:${port}`,
    projects,
    close: async () => {
      await server.close();
      await rm(root, { recursive: true, force: true });
    },
  };
};
