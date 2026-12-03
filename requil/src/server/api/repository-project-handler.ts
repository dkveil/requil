import type { ServerResponse } from 'node:http';
import type { CreatedFromRepository } from '@core/model';
import { sendJson } from '@server/http';
import { createFromRepository, toRegistryEntry } from '@server/registry';
import type { ApiHost } from './api-host.types';
import { CreateFromRepositoryInputSchema } from './api-schemas';

const REPOSITORY_MODE = 'repository';

export const isRepositoryInput = (body: Record<string, unknown>) => body.mode === REPOSITORY_MODE;

export const postRepositoryProject = async (host: ApiHost, body: Record<string, unknown>, response: ServerResponse) => {
  const parsed = CreateFromRepositoryInputSchema.safeParse(body);
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const result = await createFromRepository({ url: parsed.data.url, registryPath: host.registryPath });
  if (result.error != null) return sendJson(response, result.status, { error: result.error });
  host.refreshWatchRoots();
  const payload: CreatedFromRepository = { projects: result.projects.map(toRegistryEntry), errors: result.errors };
  return sendJson(response, 201, payload);
};
