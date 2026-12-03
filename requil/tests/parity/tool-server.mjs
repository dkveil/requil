import { existsSync } from 'node:fs';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { createServer as createNetServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PROJECTS_DIR, TOOL_ROOT } from './paths.mjs';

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

const copyProjects = async () => {
  if (!existsSync(PROJECTS_DIR)) throw new Error(`tool-server: projects directory is missing: ${PROJECTS_DIR}`);
  const root = await mkdtemp(join(tmpdir(), 'blueprint-parity-'));
  const projects = join(root, 'projects');
  await cp(PROJECTS_DIR, projects, { recursive: true });
  return { root, registry: join(projects, REGISTRY_FILE) };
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
