import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EXAMPLES_DIR, TOOL_ROOT } from '../support/paths.mjs';
import { findFreePort } from '../views/views-server.mjs';
import { UNSAFE_PROJECT_ID, writeUnsafeProject } from './unsafe-project.mjs';

const LOCALHOST = '127.0.0.1';
export const DEMO_PROJECT_ID = 'demo';

export const startCardsServer = async () => {
  const root = await mkdtemp(join(tmpdir(), 'requil-cards-'));
  const projects = join(root, 'projects');
  await cp(join(EXAMPLES_DIR, DEMO_PROJECT_ID), join(projects, DEMO_PROJECT_ID), { recursive: true });
  await writeUnsafeProject(projects);
  const registry = join(projects, 'registry.yaml');
  await writeFile(registry, `projects:\n  - path: ${DEMO_PROJECT_ID}\n  - path: ${UNSAFE_PROJECT_ID}\n`, 'utf8');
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
