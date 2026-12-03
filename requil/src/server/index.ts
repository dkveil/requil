import path from 'node:path';
import { normalizePath, type Plugin, type ViteDevServer } from 'vite';
import { PROJECT_CHANGED_EVENT } from '../core/model/api.types';
import { isPathInside } from './api/path-inside';
import { sendJson } from './http';
import { resolveRegistry, type RegistryLocation } from './registry/registry-location';
import { listWatchRoots } from './registry/watch-roots';

type ApiRuntime = typeof import('./api/runtime');

type BlueprintPluginOptions = { toolRoot: string };

type ServerPaths = { toolRoot: string; registry: RegistryLocation };

const API_RUNTIME_MODULE = '/src/server/api/runtime.ts';
const API_PREFIX = '/api/';
const CHANGE_DEBOUNCE_MS = 150;

const allowFileServing = (server: ViteDevServer, dir: string) => {
  const allowed = server.config.server.fs.allow;
  const normalized = normalizePath(path.resolve(dir));
  if (!allowed.includes(normalized)) allowed.push(normalized);
};

const attachApi = (server: ViteDevServer, paths: ServerPaths) => {
  const loadRuntime = () => server.ssrLoadModule(API_RUNTIME_MODULE) as Promise<ApiRuntime>;
  const watchedRoots = new Set<string>();
  const watchDirectory = (dir: string) => {
    if (watchedRoots.has(dir)) return;
    watchedRoots.add(dir);
    allowFileServing(server, dir);
    server.watcher.add(dir);
  };
  const refreshWatchRoots = () => listWatchRoots(paths.registry).forEach(watchDirectory);
  const host = { ...paths, refreshWatchRoots, loadModule: (file: string) => server.ssrLoadModule(file) };
  const pendingFiles = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const notifyChangedProjects = async () => {
    const files = [...pendingFiles];
    pendingFiles.clear();
    timer = null;
    refreshWatchRoots();
    const runtime = await loadRuntime();
    for (const projectId of runtime.projectsForChangedFiles(host, files)) {
      server.ws.send({ type: 'custom', event: PROJECT_CHANGED_EVENT, data: { projectId } });
    }
  };

  const registryFiles = paths.registry.files.map((file) => path.resolve(file));
  const isWatchedFile = (file: string) =>
    registryFiles.includes(path.resolve(file)) || [...watchedRoots].some((root) => isPathInside(root, file));

  const handleFileEvent = (file: string) => {
    if (!isWatchedFile(file)) return;
    pendingFiles.add(file);
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      notifyChangedProjects().catch((error: unknown) => server.config.logger.error(`[blueprint] ${String(error)}`));
    }, CHANGE_DEBOUNCE_MS);
  };

  refreshWatchRoots();
  server.watcher.add(registryFiles);
  server.watcher.on('all', (_event, file) => handleFileEvent(file));
  server.middlewares.use((request, response, next) => {
    if (!request.url?.startsWith(API_PREFIX)) return next();
    loadRuntime()
      .then((runtime) => runtime.handleApiRequest(host, request, response))
      .catch((error: unknown) => sendJson(response, 500, { error: String(error) }));
  });
};

export const blueprintPlugin = ({ toolRoot }: BlueprintPluginOptions): Plugin => {
  const registry = resolveRegistry(toolRoot);
  const registryDirs = [...new Set(registry.files.map((file) => path.dirname(file)))];
  return {
    name: 'requil',
    config: () => ({
      server: { fs: { allow: [toolRoot, ...registryDirs, ...listWatchRoots(registry)] } },
    }),
    configureServer: (server) => attachApi(server, { toolRoot, registry }),
  };
};
