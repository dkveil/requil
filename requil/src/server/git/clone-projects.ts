import fs from 'node:fs';
import path from 'node:path';
import { PROJECT_FILE } from '../../core/bundle/bundle-paths';
import { gitMessage } from './git-message';
import { CLONE_TIMEOUT_MS, NON_INTERACTIVE_ARGS } from './git-network';
import { parseRepoSource, type RepoSource } from './repo-url';
import { runGit, runGitHubCli } from './run-git';

export type CloneProjectsResult = { root: string; projectDirs: string[]; error: null } | { root: null; projectDirs: []; error: string; code: 400 | 409 | 502 };

const SKIPPED_DIRS = new Set(['node_modules']);

const failure = (code: 400 | 409 | 502, error: string): CloneProjectsResult => ({ root: null, projectDirs: [], error, code });

const uniqueDir = (parentDir: string, name: string) => {
  let candidate = path.join(parentDir, name);
  for (let counter = 2; fs.existsSync(candidate); counter += 1) candidate = path.join(parentDir, `${name}-${counter}`);
  return candidate;
};

const removeDir = (dir: string) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });

const hasGitHubCli = async (cwd: string) => (await runGitHubCli(cwd, ['--version'])).code === 0;

const cloneInto = async (source: RepoSource, targetDir: string, parentDir: string): Promise<string | null> => {
  if (source.gitHubRepo && (await hasGitHubCli(parentDir))) {
    const viaGitHub = await runGitHubCli(parentDir, ['repo', 'clone', source.gitHubRepo, targetDir], { timeoutMs: CLONE_TIMEOUT_MS });
    if (viaGitHub.code === 0) return null;
    removeDir(targetDir);
  }
  const viaGit = await runGit(parentDir, [...NON_INTERACTIVE_ARGS, 'clone', '--quiet', '--', source.url, targetDir], { timeoutMs: CLONE_TIMEOUT_MS });
  return viaGit.code === 0 ? null : gitMessage(viaGit, 'git clone failed');
};

const hasProjectFile = (dir: string) => fs.existsSync(path.join(dir, PROJECT_FILE));

const subdirectories = (dir: string) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.') && !SKIPPED_DIRS.has(entry.name))
    .map((entry) => path.join(dir, entry.name))
    .sort();

export const findProjectDirs = (root: string): string[] => {
  if (hasProjectFile(root)) return [root];
  return subdirectories(root).flatMap((first) => (hasProjectFile(first) ? [first] : subdirectories(first).filter(hasProjectFile)));
};

export const cloneProjects = async (url: string, targetParentDir: string): Promise<CloneProjectsResult> => {
  const source = parseRepoSource(url);
  if (typeof source === 'string') return failure(400, source);
  fs.mkdirSync(targetParentDir, { recursive: true });
  const root = uniqueDir(targetParentDir, source.name);
  const cloneError = await cloneInto(source, root, targetParentDir);
  if (cloneError) {
    removeDir(root);
    return failure(502, cloneError);
  }
  const projectDirs = findProjectDirs(root);
  if (!projectDirs.length) {
    removeDir(root);
    return failure(409, `the repository has no ${PROJECT_FILE} at its root or up to two levels deep`);
  }
  return { root, projectDirs, error: null };
};
