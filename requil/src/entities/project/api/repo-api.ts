import type { CreatedFromRepository, CreateFromRepositoryInput, RepoStatus } from '@core/model';
import { projectUrl, requestJson } from './project-api';
import { CreatedFromRepositorySchema, RepoStatusSchema } from './repo-api.schema';

const JSON_HEADERS = { 'content-type': 'application/json' };

type RepoPostAction = 'fetch' | 'commit' | 'pull' | 'push';

const repoUrl = (projectId: string) => `${projectUrl(projectId)}/repo`;

const postRepo = (projectId: string, action: RepoPostAction, body: unknown = {}): Promise<RepoStatus> =>
  requestJson(`${repoUrl(projectId)}/${action}`, RepoStatusSchema, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(body) });

export const fetchRepoStatusRequest = (projectId: string): Promise<RepoStatus> => requestJson(repoUrl(projectId), RepoStatusSchema);

export const checkRepoRequest = (projectId: string) => postRepo(projectId, 'fetch');

export const commitRepoRequest = (projectId: string, message: string) => postRepo(projectId, 'commit', { message });

export const pullRepoRequest = (projectId: string) => postRepo(projectId, 'pull');

export const pushRepoRequest = (projectId: string) => postRepo(projectId, 'push');

export const createFromRepositoryRequest = (url: string): Promise<CreatedFromRepository> => {
  const input: CreateFromRepositoryInput = { mode: 'repository', url };
  return requestJson('/api/projects', CreatedFromRepositorySchema, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(input) });
};
