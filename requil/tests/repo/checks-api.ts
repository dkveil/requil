import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { handleApiRequest } from '@server/api/runtime';
import { registryAt } from '@server/registry';
import {
  type Check,
  cloneWorkingCopy,
  commitAll,
  createBareWith,
  fileUrl,
  git,
  PROJECT_DIR,
  PROJECT_ID,
  projectYaml,
  SAMPLE_FILES,
  writeFiles,
} from './repo-fixture';

const LOCALHOST = '127.0.0.1';
const JSON_HEADERS = { 'content-type': 'application/json' };
const PLAIN_ID = 'plain-sample';

type Reply = { status: number; body: Record<string, unknown> };

const call = async (url: string, method: string, body?: unknown): Promise<Reply> => {
  const response = await fetch(url, body == null ? { method } : { method, headers: JSON_HEADERS, body: JSON.stringify(body) });
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
};

const withApi = async <T>(registryPath: string, run: (base: string) => Promise<T>): Promise<T> => {
  let refreshed = 0;
  const host = { toolRoot: process.cwd(), registry: registryAt(registryPath), refreshWatchRoots: () => (refreshed += 1) };
  const server = createServer((request, response) => void handleApiRequest(host, request, response));
  await new Promise<void>((resolve) => server.listen(0, LOCALHOST, resolve));
  const { port } = server.address() as AddressInfo;
  try {
    return await run(`http://${LOCALHOST}:${port}/api`);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
};

const prepare = async (root: string) => {
  const bare = await createBareWith(root, 'api-origin', SAMPLE_FILES);
  const work = await cloneWorkingCopy(root, bare, 'api-work');
  const other = await cloneWorkingCopy(root, bare, 'api-other');
  const registryDir = join(root, 'registry');
  const plainDir = join(root, 'plain-api-project');
  mkdirSync(registryDir, { recursive: true });
  writeFiles(plainDir, { 'project.yaml': projectYaml(PLAIN_ID, 'Plain sample') });
  const registryPath = join(registryDir, 'registry.yaml');
  const toPath = (dir: string) => dir.split('\\').join('/');
  writeFileSync(registryPath, `projects:\n  - path: ${toPath(join(work, PROJECT_DIR))}\n  - path: ${toPath(plainDir)}\n`, 'utf8');
  const nestedBare = await createBareWith(root, 'team-maps', {
    'alpha/project.yaml': projectYaml('alpha', 'Alpha'),
    'beta/project.yaml': projectYaml(PROJECT_ID, 'Clashing id'),
  });
  return { work, other, registryDir, registryPath, nestedBare };
};

const repoRouteChecks = async (base: string, work: string, other: string): Promise<Check[]> => {
  const repo = `${base}/projects/${PROJECT_ID}/repo`;
  const status = await call(repo, 'GET');
  writeFiles(other, { [`${PROJECT_DIR}/kinds/remote.yaml`]: 'id: remote\nname: Remote\n' });
  await commitAll(other, 'remote change');
  await git(other, ['push', '-q']);
  const fetched = await call(`${repo}/fetch`, 'POST', {});
  const pulled = await call(`${repo}/pull`, 'POST', {});
  const emptyMessage = await call(`${repo}/commit`, 'POST', { message: '' });
  const nothing = await call(`${repo}/commit`, 'POST', { message: 'docs: nothing' });
  writeFiles(work, { [`${PROJECT_DIR}/kinds/local.yaml`]: 'id: local\nname: Local\n' });
  const committed = await call(`${repo}/commit`, 'POST', { message: 'docs: update sample map' });
  const pushed = await call(`${repo}/push`, 'POST', {});
  const unknownAction = await call(`${repo}/rebase`, 'POST', {});
  const wrongMethod = await call(`${repo}/fetch`, 'GET');
  const plain = await call(`${base}/projects/${PLAIN_ID}/repo`, 'GET');
  const plainCommit = await call(`${base}/projects/${PLAIN_ID}/repo/commit`, 'POST', { message: 'x' });
  const missing = await call(`${base}/projects/nowhere/repo`, 'GET');
  return [
    { label: 'api: GET repo gives the status', ok: status.status === 200 && status.body.isRepo === true && status.body.branch === 'main', detail: JSON.stringify(status.body).slice(0, 200) },
    { label: 'api: POST repo/fetch sees the remote commit', ok: fetched.status === 200 && fetched.body.behind === 1, detail: JSON.stringify(fetched.body).slice(0, 200) },
    { label: 'api: POST repo/pull fast-forwards', ok: pulled.status === 200 && pulled.body.behind === 0 && existsSync(join(work, PROJECT_DIR, 'kinds', 'remote.yaml')) },
    { label: 'api: POST repo/commit refuses an empty message (400) and no changes (409)', ok: emptyMessage.status === 400 && nothing.status === 409, detail: `${emptyMessage.status} ${nothing.status}` },
    { label: 'api: POST repo/commit commits, POST repo/push pushes', ok: committed.status === 200 && committed.body.ahead === 1 && pushed.status === 200 && pushed.body.ahead === 0, detail: `${committed.status} ${pushed.status} ${String(pushed.body.error ?? '')}` },
    { label: 'api: unknown repo action is a 404, GET on an action a 405', ok: unknownAction.status === 404 && wrongMethod.status === 405, detail: `${unknownAction.status} ${wrongMethod.status}` },
    { label: 'api: project outside a repository gives isRepo false, commit 409', ok: plain.status === 200 && plain.body.isRepo === false && plainCommit.status === 409, detail: `${plain.status} ${plainCommit.status}` },
    { label: 'api: unknown project is a 404', ok: missing.status === 404 },
  ];
};

const createChecks = async (base: string, registryDir: string, registryPath: string, nestedBare: string): Promise<Check[]> => {
  const created = await call(`${base}/projects`, 'POST', { mode: 'repository', url: fileUrl(nestedBare) });
  const registryText = readFileSync(registryPath, 'utf8');
  const registry = await call(`${base}/registry`, 'GET');
  const again = await call(`${base}/projects`, 'POST', { mode: 'repository', url: fileUrl(nestedBare) });
  const invalid = await call(`${base}/projects`, 'POST', { mode: 'repository', url: '--upload-pack=x' });
  const noUrl = await call(`${base}/projects`, 'POST', { mode: 'repository' });
  const projects = (created.body.projects ?? []) as { id: string; path: string }[];
  const errors = (created.body.errors ?? []) as string[];
  const ids = ((registry.body.projects ?? []) as { id: string }[]).map((project) => project.id);
  const clones = readdirSync(registryDir).filter((entry) => entry.startsWith('team-maps'));
  return [
    {
      label: 'api: POST projects with a repository registers the found projects',
      ok: created.status === 201 && projects.map((project) => `${project.id}@${project.path}`).join(',') === 'alpha@team-maps/alpha' && registryText.includes('- path: team-maps/alpha'),
      detail: JSON.stringify(created.body),
    },
    { label: 'api: an id already in the registry is reported for that project', ok: errors.length === 1 && errors[0]?.includes(`"${PROJECT_ID}" is already in the registry`) === true && !registryText.includes('team-maps/beta'), detail: errors.join('; ') },
    { label: 'api: the registry lists the cloned project', ok: ids.includes('alpha') },
    { label: 'api: a second clone with only taken ids is a 409 and is removed', ok: again.status === 409 && clones.join(',') === 'team-maps', detail: `${again.status} ${clones.join(',')}` },
    { label: 'api: invalid or missing URL is a 400', ok: invalid.status === 400 && noUrl.status === 400, detail: `${invalid.status} ${noUrl.status}` },
  ];
};

export const apiChecks = async (root: string): Promise<Check[]> => {
  const { work, other, registryDir, registryPath, nestedBare } = await prepare(root);
  return withApi(registryPath, async (base) => [...(await repoRouteChecks(base, work, other)), ...(await createChecks(base, registryDir, registryPath, nestedBare))]);
};
