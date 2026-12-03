import fs from 'node:fs';
import { runGit } from './run-git';

export type RepoLocation = { dir: string; root: string; prefix: string };

const IGNORED_CODE = 0;

const isIgnored = async (dir: string) => (await runGit(dir, ['check-ignore', '-q', '--', '.'])).code === IGNORED_CODE;

export const locateRepo = async (projectDir: string): Promise<RepoLocation | null> => {
  if (!fs.existsSync(projectDir)) return null;
  const located = await runGit(projectDir, ['rev-parse', '--show-toplevel', '--show-prefix']);
  if (located.code !== 0) return null;
  const [root = '', prefix = ''] = located.out.split(/\r?\n/);
  if (!root) return null;
  if (prefix && (await isIgnored(projectDir))) return null;
  return { dir: projectDir, root, prefix };
};
