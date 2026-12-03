import type { PackEntry, PackInstallInput, PackInstallResponse } from '@core/model';
import { projectUrl, requestJson } from './project-api';
import { PackInstallResponseSchema, PackListSchema } from './pack-api.schema';

const JSON_HEADERS = { 'content-type': 'application/json' };

export const fetchPacksRequest = async (): Promise<PackEntry[]> => (await requestJson('/api/packs', PackListSchema)).packs;

export const postPackRequest = (projectId: string, input: PackInstallInput): Promise<PackInstallResponse> =>
  requestJson(`${projectUrl(projectId)}/packs`, PackInstallResponseSchema, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(input) });
