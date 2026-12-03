import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const toolRoot = fileURLToPath(new URL('..', import.meta.url));
const layer = (name) => resolve(toolRoot, 'src', name);

export const runTypeScript = async (modulePath, args) => {
  const server = await createServer({
    configFile: false,
    root: toolRoot,
    logLevel: 'error',
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@core': layer('core'),
        '@server': layer('server'),
        '@cli': layer('cli'),
        '@shared': layer('shared'),
        '@features': layer('features'),
        '@entities': layer('entities'),
        '@widgets': layer('widgets'),
      },
    },
  });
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
