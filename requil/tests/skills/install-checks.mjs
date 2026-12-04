import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, lstatSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { BUNDLE_ROOT, TOOL_ROOT } from '../support/paths.mjs';

const SKILLS_ROOT = join(BUNDLE_ROOT, 'skills');
const SKILL_FILE = 'SKILL.md';
const RECORD_FILE = '.requil-skills.json';

const check = (label, ok, detail = '') => ({ label, ok, detail });

export const sourceSkillNames = () =>
  readdirSync(SKILLS_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(SKILLS_ROOT, entry.name, SKILL_FILE)))
    .map((entry) => entry.name)
    .sort();

const requilIn = (home) => (...args) => {
  const result = spawnSync(process.execPath, [join(TOOL_ROOT, 'bin/requil.mjs'), 'skills', ...args], { cwd: TOOL_ROOT, encoding: 'utf8', env: { ...process.env, REQUIL_HOME: home } });
  return { code: result.status, out: `${result.stdout}${result.stderr}` };
};

const sha = (text) => createHash('sha256').update(text).digest('hex');

const sameAsSource = (dir, name) => readFileSync(join(dir, name, SKILL_FILE), 'utf8') === readFileSync(join(SKILLS_ROOT, name, SKILL_FILE), 'utf8');

const statusLine = (out, name) => out.split('\n').find((line) => line.includes(` ${name} (`) || line.trimEnd().endsWith(` ${name}`)) ?? '';

export const installChecks = (root) => {
  const names = sourceSkillNames();
  const [first = '', second = ''] = names;
  const project = join(root, 'project');
  const home = join(root, 'home');
  const requil = requilIn(home);
  const claudeDir = join(project, '.claude', 'skills');
  const codexDir = join(project, '.agents', 'skills');

  const listed = requil('list');
  const planned = requil('install', '--project', project, '--agent', 'all', '--dry-run');
  const untouchedByDryRun = !existsSync(join(project, '.claude')) && !existsSync(join(project, '.agents'));
  const installed = requil('install', '--project', project, '--agent', 'all');
  const copiesMatch = names.every((name) => sameAsSource(claudeDir, name) && sameAsSource(codexDir, name));
  const fresh = requil('status', '--project', project, '--agent', 'all');
  const again = requil('install', '--project', project);

  appendFileSync(join(claudeDir, first, SKILL_FILE), '\nA local edit.\n');
  const edited = readFileSync(join(claudeDir, first, SKILL_FILE), 'utf8');
  const differs = requil('status', '--project', project);
  const refused = requil('install', '--project', project);
  const keptEdit = readFileSync(join(claudeDir, first, SKILL_FILE), 'utf8') === edited;
  const refusedDry = requil('install', '--project', project, '--dry-run');
  const forced = requil('install', '--project', project, '--force');
  const restored = sameAsSource(claudeDir, first);

  const older = 'An older version of the skill.\n';
  writeFileSync(join(claudeDir, first, SKILL_FILE), older);
  const record = JSON.parse(readFileSync(join(claudeDir, RECORD_FILE), 'utf8'));
  record.skills[first].files[SKILL_FILE] = sha(older);
  writeFileSync(join(claudeDir, RECORD_FILE), JSON.stringify(record));
  const behind = requil('status', '--project', project, first);
  const updated = requil('install', '--project', project, first);
  const updatedOk = sameAsSource(claudeDir, first);

  const userInstall = requil('install', '--user', second || first);
  const userDir = join(home, '.claude', 'skills');
  const userCopy = existsSync(join(userDir, second || first, SKILL_FILE));
  const onlyOne = readdirSync(userDir).filter((name) => name !== RECORD_FILE).length === 1;

  const linked = requil('install', '--user', '--agent', 'codex', '--link', first);
  const linkPath = join(home, '.agents', 'skills', first);
  const isLink = existsSync(linkPath) && lstatSync(linkPath).isSymbolicLink();
  const linkStatus = requil('status', '--user', '--agent', 'codex', first);
  const switched = requil('install', '--user', '--agent', 'codex', first);
  const isCopyNow = existsSync(linkPath) && !lstatSync(linkPath).isSymbolicLink() && sameAsSource(join(home, '.agents', 'skills'), first);
  const sourceIntact = names.every((name) => existsSync(join(SKILLS_ROOT, name, SKILL_FILE)));
  if (existsSync(linkPath) && lstatSync(linkPath).isSymbolicLink()) unlinkSync(linkPath);

  const noTarget = requil('install');
  const bothTargets = requil('install', '--project', project, '--user');
  const badAgent = requil('status', '--project', project, '--agent', 'cursor');
  const badName = requil('install', '--project', project, 'no-such-skill');
  const badFlag = requil('install', '--project', project, '--forse');
  const missingDir = requil('status', '--project', join(root, 'missing'));
  const badAction = requil('upgrade');

  return [
    check('skills list: one line per skill folder with SKILL.md, exit 0', listed.code === 0 && names.length > 0 && names.every((name) => listed.out.split('\n').some((line) => line.startsWith(`${name}\t`))), listed.out),
    check('skills install --dry-run: prints the plan for both agents and writes nothing', planned.code === 0 && untouchedByDryRun && planned.out.includes('Dry run') && planned.out.includes('.agents') && planned.out.split('\n').filter((line) => line.trim().startsWith('create')).length === names.length * 2, planned.out),
    check('skills install --agent all: copies every skill to .claude/skills and .agents/skills', installed.code === 0 && copiesMatch && installed.out.includes(`created ${names.length * 2},`) && existsSync(join(claudeDir, RECORD_FILE)), installed.out),
    check('skills status: everything up to date after an install', fresh.code === 0 && fresh.out.includes(`${names.length * 2} up to date, 0 behind, 0 differs, 0 missing`), fresh.out),
    check('skills install twice: the second run keeps every skill', again.code === 0 && again.out.includes(`kept ${names.length},`), again.out),
    check('skills status: an edited copy differs', differs.out.includes('differs') && statusLine(differs.out, first).includes('differs'), differs.out),
    check('skills install: refuses an edited copy with exit 1 and writes nothing', refused.code === 1 && refused.out.includes('refuse') && refused.out.includes('--force') && keptEdit && refusedDry.code === 1, refused.out),
    check('skills install --force: overwrites the edited copy', forced.code === 0 && forced.out.includes('replace') && restored, forced.out),
    check('skills status: an unedited older install is behind and install updates it without --force', behind.out.includes('behind') && updated.code === 0 && updated.out.includes('update') && updatedOk, `${behind.out} | ${updated.out}`),
    check('skills install --user: honours REQUIL_HOME and installs only the named skill', userInstall.code === 0 && userCopy && onlyOne && userInstall.out.includes(home), userInstall.out),
    check('skills install --link: links the skill, status reads through the link, a copy install switches back', linked.code === 0 && isLink && linkStatus.out.includes('up to date') && linkStatus.out.includes('(link)') && switched.code === 0 && switched.out.includes('replace') && isCopyNow && sourceIntact, `${linked.out} | ${linkStatus.out} | ${switched.out}`),
    check('skills: a missing or double target, an unknown agent, skill, flag, directory or action exit 1', [noTarget, bothTargets, badAgent, badName, badFlag, missingDir, badAction].every((run) => run.code === 1) && badName.out.includes(first) && badFlag.out.includes('--force'), [noTarget, bothTargets, badAgent, badName, badFlag, missingDir, badAction].map((run) => `${run.code}:${run.out.split('\n')[0]}`).join(' | ')),
  ];
};
