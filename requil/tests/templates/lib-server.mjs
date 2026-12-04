import { TOOL_ROOT } from '../support/paths.mjs';
import { findFreePort } from '../views/views-server.mjs';

const LOCALHOST = '127.0.0.1';

export const startLibServer = async () => {
  const { createServer } = await import('vite');
  const port = await findFreePort();
  const server = await createServer({
    configFile: false,
    root: TOOL_ROOT,
    appType: 'custom',
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { port, strictPort: true, host: LOCALHOST, hmr: false, watch: null },
  });
  await server.listen();
  return { url: `http://${LOCALHOST}:${port}`, close: () => server.close() };
};
