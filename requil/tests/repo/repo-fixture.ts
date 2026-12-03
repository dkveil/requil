import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runGit } from '@server/git';

export type Check = { label: string; ok: boolean; detail?: string };

export type Files = Record<string, string>;

export const PROJECT_ID = 'repo-sample';
export const PROJECT_DIR = 'maps/sample';
export const OUTSIDE_FILE = 'README.md';

const IDENTITY = [
  ['user.name', 'Requil Test'],
  ['user.email', 'requil-test@example.invalid'],
  ['commit.gpgsign', 'false'],
  ['core.autocrlf', 'false'],
  ['init.defaultBranch', 'main'],
];

export const git = async (cwd: string, args: string[]) => {
  const result = await runGit(cwd, args);
  if (result.code !== 0) throw new Error(`git ${args.join(' ')} in ${cwd}: ${result.err.trim()}`);
  return result.out.trim();
};

export const writeFiles = (root: string, files: Files) => {
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), content, 'utf8');
  }
};

export const configure = async (dir: string) => {
  for (const [key = '', value = ''] of IDENTITY) await git(dir, ['config', key, value]);
};

export const commitAll = async (dir: string, message: string) => {
  await git(dir, ['add', '-A']);
  await git(dir, ['commit', '-q', '-m', message]);
};

export const fileUrl = (dir: string) => pathToFileURL(dir).href;

export const createTempRoot = () => mkdtempSync(join(tmpdir(), 'requil-repo-'));

export const removeTempRoot = (root: string) => rmSync(root, { recursive: true, force: true, maxRetries: 5 });

export const projectYaml = (id: string, name: string) => `id: ${id}\nname: ${name}\n`;

export const createBareWith = async (root: string, name: string, files: Files) => {
  const bare = join(root, `${name}.git`);
  const seed = join(root, `${name}-seed`);
  await git(root, ['init', '-q', '--bare', '-b', 'main', bare]);
  await git(root, ['clone', '-q', '--', bare, seed]);
  await configure(seed);
  writeFiles(seed, files);
  await commitAll(seed, 'initial map');
  await git(seed, ['push', '-q', 'origin', 'HEAD:main']);
  return bare;
};

export const cloneWorkingCopy = async (root: string, bare: string, name: string) => {
  const dir = join(root, name);
  await git(root, ['clone', '-q', '-c', 'core.autocrlf=false', '--', bare, dir]);
  await configure(dir);
  return dir;
};

export const SAMPLE_FILES: Files = {
  [OUTSIDE_FILE]: '# Sample repository\n',
  [`${PROJECT_DIR}/project.yaml`]: projectYaml(PROJECT_ID, 'Repo sample'),
  [`${PROJECT_DIR}/kinds/note.yaml`]: 'id: note\nname: Note\n',
};
