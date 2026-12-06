import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TOOL_ROOT } from '../support/paths.mjs';
import { findShell, runShell } from '../support/shell.mjs';
import { runCli } from '../index/run-cli';
import { type Check, PROJECT_FILES, REPO_ID, withSample, writeFiles } from './sample-project';

type ShellRun = { code: number | null; out: string };

const SKILL_DIR = ['.claude', 'skills', 'requil-sync'];
const SCRIPT = 'scripts/requil-sync.sh';
const LOCAL_FILE = '.requil.local';
const NO_PATH_PROJECT = { 'project.yaml': `id: mapping-sample\nname: Mapping sample\nrepos:\n  - { id: ${REPO_ID}, role: frontend, branch: main }\n` };

const skillDir = (app: string) => join(app, ...SKILL_DIR);

const initRepo = (dir: string) => {
  mkdirSync(dir, { recursive: true });
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: dir });
};

const read = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8') : '');

const checkFolderOutput = () =>
  withSample(async ({ project, app }): Promise<Check[]> => {
    const dir = skillDir(app);
    const first = await runCli(['hook', project, '--repo', REPO_ID, '--out-dir', dir]);
    const skill = read(join(dir, 'SKILL.md'));
    const script = read(join(dir, SCRIPT));
    const executable = process.platform === 'win32' || (existsSync(join(dir, SCRIPT)) && (statSync(join(dir, SCRIPT)).mode & 0o111) !== 0);
    writeFileSync(join(dir, 'SKILL.md'), 'local edits\n', 'utf8');
    const refused = await runCli(['hook', project, '--repo', REPO_ID, '--out-dir', dir]);
    const kept = read(join(dir, 'SKILL.md'));
    const forced = await runCli(['hook', project, '--repo', REPO_ID, '--out-dir', dir, '--force']);
    const agents = await runCli(['hook', project, '--repo', REPO_ID, '--format', 'agents', '--out-dir', dir]);
    const both = await runCli(['hook', project, '--repo', REPO_ID, '--out', join(dir, 'x.md'), '--out-dir', dir]);
    const noValue = await runCli(['hook', project, '--repo', REPO_ID, '--out-dir']);
    return [
      { label: 'hook --out-dir: writes SKILL.md and scripts/requil-sync.sh', ok: first.code === 0 && skill.startsWith('---\nname: requil-sync\ndescription: "') && script.startsWith('#!/bin/sh\n') && executable, detail: first.out },
      { label: 'hook --out-dir: SKILL.md starts with doctor and uses the script subcommands', ok: skill.includes('On a new machine run `sync doctor` first') && skill.includes('`sync brief`') && skill.includes('`sync check`') && skill.includes('sync requil entity set .') && !skill.includes('bin/requil.mjs') && !skill.includes('<path to'), detail: skill },
      { label: 'hook --out-dir: the script carries the repository, the project and the defaults', ok: script.includes(`REPO_ID='${REPO_ID}'`) && script.includes("PROJECT_ID='mapping-sample'") && script.includes("DEFAULT_MAP_DIR='../project'") && /DEFAULT_TOOL_DIR='[^']+'/.test(script) && !script.includes('@@'), detail: script.slice(0, 300) },
      { label: 'hook --out-dir: refuses to overwrite without --force, --force overwrites', ok: refused.code === 1 && kept === 'local edits\n' && forced.code === 0 && read(join(dir, 'SKILL.md')) === skill, detail: `${refused.out} | ${forced.out}` },
      { label: 'hook --out-dir: not with --format agents, not with --out, needs a value', ok: agents.code === 1 && both.code === 1 && noValue.code === 1, detail: `${agents.out} | ${both.out} | ${noValue.out}` },
    ];
  });

const checkFolderWithoutPaths = () =>
  withSample(async ({ project, app }): Promise<Check[]> => {
    writeFiles(project, NO_PATH_PROJECT);
    const dir = skillDir(app);
    const { code, out } = await runCli(['hook', project, '--repo', REPO_ID, '--out-dir', dir]);
    const skill = read(join(dir, 'SKILL.md'));
    const script = read(join(dir, SCRIPT));
    return [
      { label: 'hook --out-dir without a local path: complete, no placeholders to edit, empty defaults', ok: code === 0 && !skill.includes('<path to') && skill.includes('no paths were known') && script.includes("DEFAULT_MAP_DIR=''") && script.includes("DEFAULT_TOOL_DIR=''"), detail: out },
    ];
  });

const scriptChecks = async (shell: string, root: string, project: string, app: string): Promise<Check[]> => {
  await runCli(['check', project]);
  await runCli(['hook', project, '--repo', REPO_ID, '--out-dir', skillDir(app)]);
  const sync = (cwd: string, args: string[], env: Record<string, string> = {}): ShellRun => runShell(shell, join(skillDir(cwd), SCRIPT), args, { cwd, env });

  const fromDefaults = sync(app, ['doctor']);
  const brief = sync(app, ['brief']);
  const since = sync(app, ['brief', '--since', 'HEAD~1']);
  const checked = sync(app, ['check']);
  const inMap = sync(app, ['requil', 'list', '.', 'screen']);
  const usage = sync(app, ['publish']);
  const bareRequil = sync(app, ['requil']);

  const other = join(root, 'other map');
  cpSync(project, other, { recursive: true });
  sync(app, ['init']);
  writeFileSync(join(app, LOCAL_FILE), 'REQUIL_MAP_DIR="../other map"\r\nREQUIL_TOOL_DIR=\n', 'utf8');
  const fromLocal = sync(app, ['doctor']);
  const fromEnv = sync(app, ['doctor'], { REQUIL_MAP_DIR: project });
  const wrongEnv = sync(app, ['brief'], { REQUIL_MAP_DIR: join(root, 'missing') });
  const wrongDoctor = sync(app, ['doctor'], { REQUIL_MAP_DIR: join(root, 'missing') });
  execFileSync('git', ['-c', 'core.autocrlf=false', 'add', '-f', LOCAL_FILE], { cwd: app, stdio: 'pipe' });
  const trackedDoctor = sync(app, ['doctor']);
  const trackedBrief = sync(app, ['brief']);
  execFileSync('git', ['rm', '-q', '--cached', LOCAL_FILE], { cwd: app });

  const bare = join(root, 'bare project');
  cpSync(project, bare, { recursive: true });
  writeFiles(bare, NO_PATH_PROJECT);
  await runCli(['check', bare]);
  const second = join(root, 'app two');
  initRepo(second);
  writeFileSync(join(second, '.gitignore'), 'node_modules', 'utf8');
  await runCli(['hook', bare, '--repo', REPO_ID, '--out-dir', skillDir(second)]);
  const appScript = join(skillDir(app), SCRIPT);
  const fromOtherRepo = runShell(shell, appScript, ['doctor'], { cwd: second });
  const briefFromOtherRepo = runShell(shell, appScript, ['brief'], { cwd: second });
  const withAppRoot = runShell(shell, appScript, ['doctor'], { cwd: root, env: { REQUIL_APP_ROOT: second } });
  const nothing = sync(second, ['doctor']);
  const nothingBrief = sync(second, ['brief']);
  const initFirst = sync(second, ['init']);
  const created = read(join(second, LOCAL_FILE));
  writeFileSync(join(second, LOCAL_FILE), `REQUIL_MAP_DIR=${bare}\nREQUIL_TOOL_DIR=\n`, 'utf8');
  const initAgain = sync(second, ['init']);
  const kept = read(join(second, LOCAL_FILE));
  const ignore = read(join(second, '.gitignore'));
  const ignored = (() => {
    try {
      execFileSync('git', ['check-ignore', '-q', LOCAL_FILE], { cwd: second });
      return true;
    } catch {
      return false;
    }
  })();
  const toolless = sync(second, ['doctor']);
  const toollessBrief = sync(second, ['brief']);
  writeFileSync(join(second, LOCAL_FILE), `REQUIL_MAP_DIR=${bare}\nREQUIL_TOOL_DIR=${TOOL_ROOT}\n`, 'utf8');
  const unknownCheckout = sync(second, ['doctor']);
  writeFileSync(join(bare, 'repos.local.yaml'), `${REPO_ID}: { path: ${JSON.stringify(second)} }\n`, 'utf8');
  const known = sync(second, ['doctor']);

  return [
    { label: 'sync doctor: the defaults from generation, exit 0', ok: fromDefaults.code === 0 && fromDefaults.out.includes('from the default written at generation') && fromDefaults.out.includes('map project: Mapping sample (mapping-sample)') && fromDefaults.out.includes('local checkout') && fromDefaults.out.includes('OK: ready'), detail: fromDefaults.out },
    { label: 'sync brief: map-brief for this repository, --since passes through', ok: brief.code === 0 && brief.out.includes(`## Changes in \`${REPO_ID}\``) && brief.out.includes('### Commits (3)') && since.code === 0 && since.out.includes('### Commits (1)'), detail: `${brief.out.slice(0, 400)} | ${since.out.slice(0, 400)}` },
    { label: 'sync check and sync requil: run in the map, exit 0', ok: checked.code === 0 && checked.out.includes('Errors: 0') && inMap.code === 0 && inMap.out.includes('screen/cart'), detail: `${checked.out} | ${inMap.out}` },
    { label: 'sync: an unknown subcommand or a bare requil exits 2', ok: usage.code === 2 && usage.out.includes('usage:') && bareRequil.code === 2, detail: `${usage.out} | ${bareRequil.out}` },
    { label: 'sync doctor: the local file wins over the defaults (CRLF, quotes, a path with a space)', ok: fromLocal.code === 0 && fromLocal.out.includes(`REQUIL_MAP_DIR in `) && fromLocal.out.includes('other map'), detail: fromLocal.out },
    { label: 'sync doctor: the environment wins over the local file', ok: fromEnv.code === 0 && fromEnv.out.includes('the environment variable REQUIL_MAP_DIR') && !fromEnv.out.includes('other map'), detail: fromEnv.out },
    { label: 'sync: a wrong explicit path exits 3 in brief and 1 in doctor', ok: wrongEnv.code === 3 && wrongEnv.out.includes('no project.yaml') && wrongDoctor.code === 1 && wrongDoctor.out.includes('problem:') && wrongDoctor.out.includes('FAILED'), detail: `${wrongEnv.out} | ${wrongDoctor.out}` },
    { label: 'sync without any path: doctor exits 1 and says what to set, brief exits 3', ok: nothing.code === 1 && nothing.out.includes('no map project is set') && nothing.out.includes('REQUIL_MAP_DIR') && nothingBrief.code === 3, detail: `${nothing.out} | ${nothingBrief.out}` },
    { label: 'sync init: writes the two keys and git-ignores the file', ok: initFirst.code === 0 && created === 'REQUIL_MAP_DIR=\nREQUIL_TOOL_DIR=\n' && ignored && ignore === `node_modules\n/${LOCAL_FILE}\n`, detail: `${initFirst.out} | ${JSON.stringify(ignore)}` },
    { label: 'sync init: idempotent, keeps the file and the ignore line', ok: initAgain.code === 0 && initAgain.out.includes('kept') && kept.startsWith('REQUIL_MAP_DIR=') && kept.includes('bare project') && read(join(second, '.gitignore')) === ignore, detail: initAgain.out },
    { label: 'sync: a tracked .requil.local is ignored with a warning, doctor reports it', ok: trackedDoctor.code === 1 && trackedDoctor.out.includes('is tracked by git') && trackedDoctor.out.includes('from the default written at generation') && !trackedDoctor.out.includes('other map') && trackedBrief.code === 0 && trackedBrief.out.includes('warning:') && !trackedBrief.out.includes('other map'), detail: `${trackedDoctor.out} | ${trackedBrief.out.slice(0, 400)}` },
    { label: 'sync: run from another repository, the script keeps its own application root', ok: fromOtherRepo.code === 0 && /application repository: \S*app \(tracked/.test(fromOtherRepo.out) && !fromOtherRepo.out.includes('app two') && briefFromOtherRepo.code === 0 && briefFromOtherRepo.out.includes('### Commits (3)'), detail: `${fromOtherRepo.out} | ${briefFromOtherRepo.out.slice(0, 300)}` },
    { label: 'sync: REQUIL_APP_ROOT names the application root explicitly', ok: withAppRoot.out.includes('app two') && withAppRoot.out.includes('the environment variable REQUIL_APP_ROOT'), detail: withAppRoot.out },
    { label: 'sync: the INDEX.md of the map is only a hint, the tool it names is not run', ok: toolless.code === 1 && toolless.out.includes('INDEX.md points at') && toolless.out.includes('if you trust it') && !toolless.out.includes('tool version') && toollessBrief.code === 3, detail: `${toolless.out} | ${toollessBrief.out}` },
    { label: 'sync doctor: a checkout the map does not know is a problem', ok: unknownCheckout.code === 1 && unknownCheckout.out.includes('repos.local.yaml'), detail: unknownCheckout.out },
    { label: 'sync doctor: ready once repos.local.yaml points at the checkout', ok: known.code === 0 && known.out.includes('OK: ready'), detail: known.out },
  ];
};

const checkSyncScript = async (): Promise<Check[]> => {
  const shell = findShell();
  if (!shell) {
    console.log('SKIPPED: no POSIX sh found for the requil-sync script checks (set REQUIL_TEST_SHELL)');
    return [];
  }
  return withSample(({ root, project, app }) => scriptChecks(shell, root, project, app), PROJECT_FILES);
};

export const syncFolderChecks = async (): Promise<Check[]> => [...(await checkFolderOutput()), ...(await checkFolderWithoutPaths()), ...(await checkSyncScript())];
