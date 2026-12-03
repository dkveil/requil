import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { commitProject, fetchRepo, pullRepo, pushRepo, repoStatus } from '@server/git';
import type { RepoStatus } from '@core/model';
import {
  type Check,
  cloneWorkingCopy,
  commitAll,
  configure,
  createBareWith,
  git,
  OUTSIDE_FILE,
  PROJECT_DIR,
  SAMPLE_FILES,
  writeFiles,
} from './repo-fixture';

const show = (status: RepoStatus) => JSON.stringify(status).slice(0, 400);

const counts = (status: RepoStatus) => (status.isRepo ? `${status.changedTotal}/${status.behind}/${status.ahead}` : 'not a repo');

const checkStatusAndScope = async (root: string, work: string): Promise<Check[]> => {
  const projectDir = join(work, PROJECT_DIR);
  const clean = await repoStatus(projectDir);
  writeFiles(work, { [`${PROJECT_DIR}/project.yaml`]: 'id: repo-sample\nname: Repo sample edited\n', [`${PROJECT_DIR}/notes/new file.md`]: 'new\n', [OUTSIDE_FILE]: '# Changed outside\n' });
  const dirty = await repoStatus(projectDir);
  const plain = join(root, 'plain-project');
  mkdirSync(plain, { recursive: true });
  const notRepo = await repoStatus(plain);
  const ignoredDir = join(work, 'ignored', 'map');
  writeFiles(work, { '.git/info/exclude': 'ignored/\n', 'ignored/map/project.yaml': 'id: ignored\nname: Ignored\n' });
  const ignored = await repoStatus(ignoredDir);
  const paths = dirty.isRepo ? dirty.changed.map((change) => `${change.status}:${change.path}`).sort().join(',') : '';
  return [
    {
      label: 'status: clean clone has branch, upstream, remote and last commit',
      ok: clean.isRepo && clean.branch === 'main' && clean.upstream === 'origin/main' && !!clean.remoteUrl && clean.changedTotal === 0 && clean.ahead === 0 && clean.behind === 0 && clean.lastCommit?.subject === 'initial map',
      detail: show(clean),
    },
    { label: 'status: changes are scoped to the project directory and relative to it', ok: paths === 'modified:project.yaml,untracked:notes/new file.md', detail: paths },
    { label: 'status: changedTotal counts only project files', ok: dirty.isRepo && dirty.changedTotal === 2, detail: counts(dirty) },
    { label: 'status: a directory outside any repository is not a repo', ok: !notRepo.isRepo, detail: show(notRepo) },
    { label: 'status: a git-ignored project directory is not a repo', ok: !ignored.isRepo, detail: show(ignored) },
  ];
};

const checkFetchAndPull = async (work: string, other: string): Promise<Check[]> => {
  const projectDir = join(work, PROJECT_DIR);
  writeFiles(other, { [`${PROJECT_DIR}/kinds/task.yaml`]: 'id: task\nname: Task\n' });
  await commitAll(other, 'add task kind');
  await git(other, ['push', '-q']);
  const beforeFetch = await repoStatus(projectDir);
  const fetched = await fetchRepo(projectDir);
  const pulled = await pullRepo(projectDir);
  return [
    { label: 'fetch: status alone does not touch the network', ok: beforeFetch.isRepo && beforeFetch.behind === 0, detail: counts(beforeFetch) },
    { label: 'fetch: detects one commit behind', ok: fetched.isRepo && fetched.behind === 1 && !fetched.fetchError, detail: show(fetched) },
    {
      label: 'pull: fast-forward brings the new file and keeps local changes',
      ok: pulled.error == null && pulled.status.behind === 0 && existsSync(join(projectDir, 'kinds', 'task.yaml')) && pulled.status.changedTotal === 2,
      detail: pulled.error ?? counts(pulled.status),
    },
  ];
};

const checkCommitAndPush = async (root: string, work: string, bare: string): Promise<Check[]> => {
  const projectDir = join(work, PROJECT_DIR);
  const empty = await commitProject(projectDir, '   ');
  const committed = await commitProject(projectDir, 'docs: update sample map');
  const outside = await git(work, ['status', '--porcelain', '--', OUTSIDE_FILE]);
  const body = await git(work, ['log', '-1', '--format=%B']);
  const files = await git(work, ['show', '--name-only', '--format=', 'HEAD']);
  const nothing = await commitProject(projectDir, 'docs: nothing');
  const pushed = await pushRepo(projectDir);
  const [local, remote] = await Promise.all([git(work, ['rev-parse', 'HEAD']), git(bare, ['rev-parse', 'main'])]);
  const notRepoCommit = await commitProject(join(root, 'plain-project'), 'x');
  return [
    { label: 'commit: an empty message is refused with 400', ok: empty.error != null && empty.code === 400, detail: empty.error ?? '' },
    { label: 'commit: commits the project directory, ahead 1', ok: committed.error == null && committed.status.changedTotal === 0 && committed.status.ahead === 1, detail: committed.error ?? counts(committed.status) },
    { label: 'commit: a changed file outside the project stays uncommitted', ok: outside === `M ${OUTSIDE_FILE}`, detail: outside },
    { label: 'commit: only project files in the commit', ok: files.split('\n').every((file) => file.startsWith(`${PROJECT_DIR}/`)) && files.includes('notes/new file.md'), detail: files },
    { label: 'commit: the message has no trailers or footers', ok: body === 'docs: update sample map', detail: body },
    { label: 'commit: nothing to commit is refused with 409', ok: nothing.error != null && nothing.code === 409 && nothing.error.includes('nothing to commit'), detail: nothing.error ?? '' },
    { label: 'push: the remote branch equals the local HEAD', ok: pushed.error == null && pushed.status.ahead === 0 && local === remote, detail: pushed.error ?? `${local} ${remote}` },
    { label: 'commit outside a repository is a 409', ok: notRepoCommit.error != null && notRepoCommit.code === 409 },
  ];
};

const checkRefusals = async (work: string, other: string): Promise<Check[]> => {
  const projectDir = join(work, PROJECT_DIR);
  await git(other, ['pull', '-q', '--ff-only']);
  writeFiles(other, { [`${PROJECT_DIR}/kinds/goal.yaml`]: 'id: goal\nname: Goal\n' });
  await commitAll(other, 'add goal kind');
  await git(other, ['push', '-q']);
  writeFileSync(join(projectDir, 'kinds', 'note.yaml'), 'id: note\nname: Local note\n', 'utf8');
  await commitProject(projectDir, 'docs: local change');
  const head = await git(work, ['rev-parse', 'HEAD']);
  const fetched = await fetchRepo(projectDir);
  const pulled = await pullRepo(projectDir);
  const blockedPush = await pushRepo(projectDir);
  const headAfter = await git(work, ['rev-parse', 'HEAD']);
  await git(work, ['switch', '-q', '-c', 'side']);
  const noUpstream = await pushRepo(projectDir);
  await git(work, ['switch', '-q', 'main']);
  return [
    { label: 'fetch: diverged branch shows ahead 1 and behind 1', ok: fetched.isRepo && fetched.ahead === 1 && fetched.behind === 1, detail: counts(fetched) },
    { label: 'pull: ff-only refuses a diverged branch and leaves HEAD', ok: pulled.error != null && pulled.code === 409 && head === headAfter, detail: pulled.error ?? '' },
    { label: 'push: a rejected push returns the git message', ok: blockedPush.error != null && blockedPush.code === 409, detail: blockedPush.error ?? '' },
    { label: 'push: a branch without upstream is refused', ok: noUpstream.error != null && noUpstream.error.includes('no upstream'), detail: noUpstream.error ?? '' },
  ];
};

const checkFetchErrors = async (root: string): Promise<Check[]> => {
  const local = join(root, 'local-only');
  mkdirSync(local, { recursive: true });
  await git(local, ['init', '-q', '-b', 'main']);
  await configure(local);
  writeFiles(local, { 'project.yaml': 'id: local-only\nname: Local only\n' });
  await commitAll(local, 'local map');
  const noRemote = await fetchRepo(local);
  await git(local, ['remote', 'add', 'origin', join(root, 'missing.git')]);
  const badRemote = await fetchRepo(local);
  return [
    { label: 'fetch: no remote gives a readable fetchError, not a failure', ok: noRemote.isRepo && noRemote.fetchError === 'the repository has no remote', detail: show(noRemote) },
    { label: 'fetch: an unreachable remote gives fetchError plus the status', ok: badRemote.isRepo && !!badRemote.fetchError && badRemote.branch === 'main', detail: show(badRemote) },
  ];
};

export const gitChecks = async (root: string): Promise<Check[]> => {
  const bare = await createBareWith(root, 'origin', SAMPLE_FILES);
  const work = await cloneWorkingCopy(root, bare, 'work');
  const other = await cloneWorkingCopy(root, bare, 'other');
  const readme = readFileSync(join(work, OUTSIDE_FILE), 'utf8');
  return [
    { label: 'fixture: working copy cloned from a bare origin', ok: readme.startsWith('# Sample') },
    ...(await checkStatusAndScope(root, work)),
    ...(await checkFetchAndPull(work, other)),
    ...(await checkCommitAndPush(root, work, bare)),
    ...(await checkRefusals(work, other)),
    ...(await checkFetchErrors(root)),
  ];
};
