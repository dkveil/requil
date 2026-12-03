import { existsSync } from 'node:fs';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { createServer as createNetServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EXAMPLES_DIR, PROJECTS_DIR, TOOL_ROOT } from './paths.mjs';

const LOCALHOST = '127.0.0.1';
const REGISTRY_FILE = 'registry.yaml';

const findFreePort = () =>
  new Promise((resolve, reject) => {
    const server = createNetServer();
    server.once('error', reject);
    server.listen(0, LOCALHOST, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

export const copyWorkspace = async (target) => {
  if (!existsSync(EXAMPLES_DIR)) throw new Error(`tool-server: examples directory is missing: ${EXAMPLES_DIR}`);
  await cp(EXAMPLES_DIR, target, { recursive: true });
  if (existsSync(PROJECTS_DIR)) await cp(PROJECTS_DIR, target, { recursive: true });
  return join(target, REGISTRY_FILE);
};

const copyProjects = async () => {
  const root = await mkdtemp(join(tmpdir(), 'blueprint-parity-'));
  const registry = await copyWorkspace(join(root, 'projects'));
  return { root, registry };
};

export const startToolServer = async () => {
  const { createServer } = await import('vite');
  const copy = await copyProjects();
  process.env.REQUIL_REGISTRY = copy.registry;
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
    registry: copy.registry,
    close: async () => {
      await server.close();
      await rm(copy.root, { recursive: true, force: true });
    },
  };
};
