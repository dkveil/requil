import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson } from '@server/http';
import { listPacks, runPackInstall } from '@server/packs';
import { resolvePacksRoot } from '@server/registry';
import type { ApiHost } from './api-host.types';
import { PackInstallInputSchema } from './api-schemas';
import { resolveProjectDir } from './project-handlers';
import { markServerWrite } from './server-writes';

const OK_STATUS = 200;

export const getPacksRoute = (host: ApiHost, response: ServerResponse) => sendJson(response, OK_STATUS, { packs: listPacks(resolvePacksRoot(host.toolRoot)) });

export const postProjectPackRoute = async (host: ApiHost, projectId: string, request: IncomingMessage, response: ServerResponse) => {
  const parsed = PackInstallInputSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = resolveProjectDir(host, projectId, response);
  if (!dir) return;
  const runtime = host.loadModule ? { loadModule: host.loadModule } : null;
  const result = await runPackInstall({ packsRoot: resolvePacksRoot(host.toolRoot), projectDir: dir, input: parsed.data, runtime, beforeWrite: markServerWrite });
  if (result.error != null) return sendJson(response, result.status, { error: result.error, plan: result.plan });
  return sendJson(response, OK_STATUS, result.response);
};
