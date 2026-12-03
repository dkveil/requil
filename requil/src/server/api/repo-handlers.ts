import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson } from '@server/http';
import { commitProject, fetchRepo, pullRepo, pushRepo, repoStatus, type RepoActionResult } from '@server/git';
import type { ApiHost } from './api-host.types';
import { RepoCommitInputSchema } from './api-schemas';
import { resolveProjectDir } from './project-handlers';

export const REPO_ACTIONS = ['fetch', 'commit', 'pull', 'push'] as const;

export type RepoAction = (typeof REPO_ACTIONS)[number];

export const isRepoAction = (value: string): value is RepoAction => REPO_ACTIONS.some((action) => action === value);

type RepoRouteParams = { host: ApiHost; projectId: string };

const OK_STATUS = 200;

const sendActionResult = (response: ServerResponse, result: RepoActionResult) =>
  result.error == null ? sendJson(response, OK_STATUS, result.status) : sendJson(response, result.code, { error: result.error });

export const getRepoRoute = async ({ host, projectId }: RepoRouteParams, response: ServerResponse) => {
  const dir = resolveProjectDir(host, projectId, response);
  if (!dir) return;
  return sendJson(response, OK_STATUS, await repoStatus(dir));
};

const runAction = async (action: RepoAction, dir: string, request: IncomingMessage, response: ServerResponse) => {
  if (action === 'fetch') return sendJson(response, OK_STATUS, await fetchRepo(dir));
  if (action === 'pull') return sendActionResult(response, await pullRepo(dir));
  if (action === 'push') return sendActionResult(response, await pushRepo(dir));
  const parsed = RepoCommitInputSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  return sendActionResult(response, await commitProject(dir, parsed.data.message));
};

export const postRepoActionRoute = async ({ host, projectId }: RepoRouteParams, action: RepoAction, request: IncomingMessage, response: ServerResponse) => {
  const dir = resolveProjectDir(host, projectId, response);
  if (!dir) return;
  return runAction(action, dir, request, response);
};
