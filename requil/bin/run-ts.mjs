import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export const TOOL_ROOT = fileURLToPath(new URL('..', import.meta.url));
const layer = (name) => resolve(TOOL_ROOT, 'src', name);

export const toolAliases = () => ({
  '@core': layer('core'),
  '@server': layer('server'),
  '@cli': layer('cli'),
  '@shared': layer('shared'),
  '@features': layer('features'),
  '@entities': layer('entities'),
  '@widgets': layer('widgets'),
});

export const createTsServer = async () => {
  const { createServer } = await import('vite');
  return createServer({
    configFile: false,
    root: TOOL_ROOT,
    logLevel: 'error',
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    resolve: { dedupe: ['react', 'react-dom'], alias: toolAliases() },
  });
};

export const createLazyRuntime = () => {
  let starting = null;
  const loadModule = async (file) => {
    starting ??= createTsServer();
    const server = await starting;
    return server.ssrLoadModule(resolve(file));
  };
  const close = async () => {
    if (!starting) return;
    const server = await starting;
    await server.close();
  };
  return { runtime: { loadModule }, close };
};

export const runTypeScript = async (modulePath, args) => {
  const server = await createTsServer();
  try {
    const loaded = await server.ssrLoadModule(resolve(modulePath));
    if (typeof loaded.main !== 'function') throw new Error(`${modulePath}: missing exported main(args)`);
    const runtime = { loadModule: (file) => server.ssrLoadModule(resolve(file)) };
    return (await loaded.main(args, runtime)) ?? 0;
  } finally {
    await server.close();
  }
};

const isEntry = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntry) {
  const [modulePath, ...args] = process.argv.slice(2);
  runTypeScript(modulePath, args).then(
    (code) => process.exit(code),
    (error) => {
      console.error(error);
      process.exit(1);
    },
  );
}
