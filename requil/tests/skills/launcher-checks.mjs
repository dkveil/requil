import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { BUNDLE_ROOT, EXAMPLES_DIR, TOOL_ROOT } from '../support/paths.mjs';
import { findShell, runShell } from '../support/shell.mjs';
import { sourceSkillNames } from './install-checks.mjs';

const SKILLS_ROOT = join(BUNDLE_ROOT, 'skills');
const LAUNCHER = 'scripts/requil.sh';
const STAMP = '.requil-tool';
const SKILL = 'requil-read';
const RECIPES_PATTERN = /^## Recipes \(`requil` = `node .*\/bin\/requil\.mjs`/m;

const check = (label, ok, detail = '') => ({ label, ok, detail });

const requil = (home, ...args) => {
  const result = spawnSync(process.execPath, [join(TOOL_ROOT, 'bin/requil.mjs'), ...args], { cwd: TOOL_ROOT, encoding: 'utf8', env: { ...process.env, REQUIL_HOME: home } });
  return { code: result.status, out: `${result.stdout}${result.stderr}` };
};

const trackedModes = () => {
  const result = spawnSync('git', ['ls-files', '-s', '--', 'skills'], { cwd: BUNDLE_ROOT, encoding: 'utf8' });
  return new Map(
    result.stdout
      .split('\n')
      .filter((line) => line.endsWith(LAUNCHER))
      .map((line) => [line.split('\t')[1] ?? '', line.split(' ')[0] ?? '']),
  );
};

const copyChecks = () => {
  const names = sourceSkillNames();
  const texts = names.map((name) => (existsSync(join(SKILLS_ROOT, name, LAUNCHER)) ? readFileSync(join(SKILLS_ROOT, name, LAUNCHER), 'utf8') : null));
  const [first] = texts;
  const modes = trackedModes();
  const notExecutable = names.filter((name) => modes.get(`skills/${name}/${LAUNCHER}`) !== '100755');
  return [
    check('launcher: every skill has scripts/requil.sh and all copies are byte identical', !!first && texts.every((text) => text === first), names.filter((_, index) => texts[index] !== first).join(', ')),
    check('launcher: a POSIX sh script with LF line endings', !!first && first.startsWith('#!/bin/sh\n') && !first.includes('\r')),
    check('launcher: tracked by git with the executable bit', !notExecutable.length, notExecutable.join(', ')),
  ];
};

const projectCopy = (root, home) => {
  const project = join(root, 'project copy');
  cpSync(join(EXAMPLES_DIR, 'sandbox'), project, { recursive: true });
  rmSync(join(project, 'ui'), { recursive: true, force: true });
  requil(home, 'check', project);
  return project;
};

const runChecks = (shell, root) => {
  const home = join(root, 'launcher home');
  const outside = join(root, 'outside');
  mkdirSync(home, { recursive: true });
  mkdirSync(outside, { recursive: true });
  const sourceLauncher = join(SKILLS_ROOT, SKILL, LAUNCHER);
  const fromSource = runShell(shell, sourceLauncher, ['skills', 'list'], { cwd: outside });
  const sourceDoctor = runShell(shell, sourceLauncher, ['doctor'], { cwd: outside });

  const installed = requil(home, 'skills', 'install', '--user', SKILL);
  const installedDir = join(home, '.claude', 'skills', SKILL);
  const stamp = existsSync(join(installedDir, STAMP)) ? readFileSync(join(installedDir, STAMP), 'utf8') : '';
  const status = requil(home, 'skills', 'status', '--user', SKILL);
  const again = requil(home, 'skills', 'install', '--user', SKILL);
  const launcher = join(installedDir, LAUNCHER);
  const fromStamp = runShell(shell, launcher, ['skills', 'list'], { cwd: outside });
  const stampDoctor = runShell(shell, launcher, ['doctor'], { cwd: outside });
  const fromEnv = runShell(shell, launcher, ['doctor'], { cwd: outside, env: { REQUIL_TOOL_DIR: TOOL_ROOT } });
  const badEnv = runShell(shell, launcher, ['skills', 'list'], { cwd: outside, env: { REQUIL_TOOL_DIR: join(root, 'missing') } });

  const project = projectCopy(root, home);
  const indexText = readFileSync(join(project, 'INDEX.md'), 'utf8');
  writeFileSync(join(installedDir, STAMP), `${join(root, 'moved tool')}\n`);
  const lost = runShell(shell, launcher, ['skills', 'list'], { cwd: outside });
  const lostDoctor = runShell(shell, launcher, ['doctor'], { cwd: outside });
  const fromIndex = runShell(shell, launcher, ['check', '.', '--no-write'], { cwd: project });
  const fromArgument = runShell(shell, launcher, ['check', 'project copy', '--no-write'], { cwd: root });
  const projectDoctor = runShell(shell, launcher, ['doctor', 'project copy'], { cwd: root });
  writeFileSync(join(project, 'INDEX.md'), indexText.replace(RECIPES_PATTERN, '## Recipes (`requil` = `node <tool>/bin/requil.mjs`'));
  const placeholder = runShell(shell, launcher, ['check', '.', '--no-write'], { cwd: project });
  const notProject = runShell(shell, sourceLauncher, ['doctor', outside], { cwd: outside });
  const tooMany = runShell(shell, sourceLauncher, ['doctor', 'a', 'b'], { cwd: outside });

  const linked = requil(home, 'skills', 'install', '--user', '--agent', 'codex', '--link', SKILL);
  const linkLauncher = join(home, '.agents', 'skills', SKILL, LAUNCHER);
  const linkDoctor = runShell(shell, linkLauncher, ['doctor'], { cwd: outside });
  const sourceClean = !existsSync(join(SKILLS_ROOT, SKILL, STAMP));
  const linkPath = join(home, '.agents', 'skills', SKILL);
  if (existsSync(linkPath) && lstatSync(linkPath).isSymbolicLink()) unlinkSync(linkPath);

  return [
    check('launcher in the repository: runs the tool from another directory', fromSource.code === 0 && fromSource.out.includes(`${SKILL}\t`), fromSource.out),
    check('launcher doctor in the repository: finds the tool through the skill folder, exit 0', sourceDoctor.code === 0 && sourceDoctor.out.includes('the skill folder') && sourceDoctor.out.includes('node: v') && sourceDoctor.out.includes('OK: ready'), sourceDoctor.out),
    check('skills install: writes the tool stamp into a copied skill', installed.code === 0 && stamp.trim().length > 0 && existsSync(join(stamp.trim(), 'bin', 'requil.mjs')) && !stamp.includes('\\'), `${installed.out} | ${stamp}`),
    check('skills status and install ignore the stamp: up to date, kept', status.out.includes('up to date') && again.out.includes('kept 1,'), `${status.out} | ${again.out}`),
    check('installed launcher: finds the tool through the stamp from another directory', fromStamp.code === 0 && fromStamp.out.includes(`${SKILL}\t`) && stampDoctor.code === 0 && stampDoctor.out.includes('the install stamp'), `${fromStamp.out} | ${stampDoctor.out}`),
    check('launcher: REQUIL_TOOL_DIR wins, a wrong value exits 3 and names the variable', fromEnv.code === 0 && fromEnv.out.includes('the environment variable REQUIL_TOOL_DIR') && badEnv.code === 3 && badEnv.out.includes('REQUIL_TOOL_DIR='), `${fromEnv.out} | ${badEnv.out}`),
    check('launcher: a stale stamp outside a project exits 3 and says how to fix it', lost.code === 3 && lost.out.includes('REQUIL_TOOL_DIR') && lost.out.includes('skills install --user') && lostDoctor.code === 1 && lostDoctor.out.includes('note: the install stamp'), `${lost.out} | ${lostDoctor.out}`),
    check('launcher: falls back to the INDEX.md of the current directory or the first directory argument', fromIndex.code === 0 && fromArgument.code === 0 && projectDoctor.out.includes('the Recipes heading'), `${fromIndex.out} | ${fromArgument.out} | ${projectDoctor.out}`),
    check('launcher doctor with a project: id, check line and repositories, exit 0', projectDoctor.code === 0 && projectDoctor.out.includes('project: ') && projectDoctor.out.includes('(sandbox)') && projectDoctor.out.includes('check: Errors: 0') && projectDoctor.out.includes('repositories: none tracked'), projectDoctor.out),
    check('launcher: an INDEX.md that does not know the tool exits 3', placeholder.code === 3, placeholder.out),
    check('launcher doctor: a directory that is not a project exits 1, extra arguments exit 2', notProject.code === 1 && notProject.out.includes('no project.yaml') && notProject.out.includes('FAILED') && tooMany.code === 2, `${notProject.out} | ${tooMany.out}`),
    check('launcher in a linked install: finds the tool through the linked folder, no stamp in the repository', linked.code === 0 && linkDoctor.code === 0 && linkDoctor.out.includes('the skill folder') && sourceClean, `${linked.out} | ${linkDoctor.out}`),
  ];
};

export const launcherChecks = (root) => {
  const shell = findShell();
  if (!shell) {
    console.log('SKIPPED: no POSIX sh found for the launcher checks (set REQUIL_TEST_SHELL)');
    return copyChecks();
  }
  return [...copyChecks(), ...runChecks(shell, root)];
};
