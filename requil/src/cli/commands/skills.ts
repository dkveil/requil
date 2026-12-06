import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_SKILL_AGENTS,
  firstSentence,
  formatSkillStep,
  parseSkillAgents,
  SKILL_AGENTS,
  summarizeSkillSteps,
  type SkillState,
} from '@core/skills';
import { resolveToolRoot } from '@server/registry';
import {
  applySkillTarget,
  listSourceSkills,
  planSkillTarget,
  resolveSkillsHome,
  resolveSkillsRoot,
  skillStatuses,
  skillTargets,
  type SkillTarget,
  type SourceSkill,
} from '@server/skills';
import { flagString, type ParsedArgs } from '../parse-args';

const TARGET_OPTIONS = '[--project <dir> | --user] [--agent claude|codex|all]';
const USAGE = `Usage: skills list | skills install ${TARGET_OPTIONS} [--link] [--force] [--dry-run] [names...] | skills status ${TARGET_OPTIONS} [names...]`;
const STATE_WIDTH = 12;
const STATES: SkillState[] = ['up to date', 'behind', 'differs', 'missing'];

type Selection = { skills: SourceSkill[]; targets: SkillTarget[]; error: null } | { error: string };

const skillsRoot = () => resolveSkillsRoot(resolveToolRoot());

const fail = (message: string) => {
  console.error(`ERROR ${message}`);
  return 1;
};

const isDirectory = (dir: string) => fs.existsSync(dir) && fs.statSync(dir).isDirectory();

const runList = () => {
  const skills = listSourceSkills(skillsRoot());
  if (!skills.length) console.log('No skills.');
  for (const skill of skills) console.log(`${skill.name}\t${skill.meta ? firstSentence(skill.meta.description) : 'SKILL.md has no valid name and description'}`);
  return 0;
};

const targetBase = (parsed: ParsedArgs): { base: string; error: null } | { error: string } => {
  const project = flagString(parsed, 'project');
  const user = parsed.flags.user === true;
  if (parsed.flags.project === true) return { error: '--project needs a directory' };
  if (project && user) return { error: 'use either --project <dir> or --user, not both' };
  if (user) return { base: resolveSkillsHome(), error: null };
  if (!project) return { error: 'choose a target: --project <dir> or --user' };
  const base = path.resolve(project);
  return isDirectory(base) ? { base, error: null } : { error: `no such directory: ${project}` };
};

const selectTargets = (parsed: ParsedArgs): Selection => {
  const target = targetBase(parsed);
  if (target.error != null) return target;
  const agentFlag = parsed.flags.agent;
  const agents = parseSkillAgents(typeof agentFlag === 'string' ? agentFlag : null);
  if (!agents || agentFlag === true) return { error: `unknown agent "${String(agentFlag)}"; use ${[...SKILL_AGENTS, ALL_SKILL_AGENTS].join(', ')}` };
  const available = listSourceSkills(skillsRoot());
  if (!available.length) return { error: `no skills found in ${skillsRoot()}` };
  const names = parsed.positional.slice(1);
  const unknown = names.filter((name) => !available.some((skill) => skill.name === name));
  if (unknown.length) return { error: `unknown skill: ${unknown.join(', ')}; available: ${available.map((skill) => skill.name).join(', ')}` };
  const skills = names.length ? available.filter((skill) => names.includes(skill.name)) : available;
  return { skills, targets: skillTargets(target.base, agents), error: null };
};

const runInstall = (parsed: ParsedArgs) => {
  const selection = selectTargets(parsed);
  if (selection.error != null) return fail(selection.error);
  const mode = parsed.flags.link ? 'link' : 'copy';
  const plans = selection.targets.map((target) => planSkillTarget(selection.skills, target, mode, Boolean(parsed.flags.force)));
  for (const plan of plans) {
    console.log(`${plan.agent}: ${plan.dir}`);
    for (const step of plan.steps) console.log(formatSkillStep(step));
  }
  const actions = plans.flatMap((plan) => plan.steps.map((step) => step.action));
  const refused = actions.filter((action) => action === 'refuse').length;
  if (refused) return fail(`${refused} installed ${refused === 1 ? 'skill differs' : 'skills differ'} from the repository; nothing was written. Use --force to overwrite.`);
  if (parsed.flags['dry-run']) {
    console.log(`Dry run: would have ${summarizeSkillSteps(actions)}. Nothing was written.`);
    return 0;
  }
  for (const plan of plans) applySkillTarget(plan, resolveToolRoot());
  console.log(`Done: ${summarizeSkillSteps(actions)}.`);
  return 0;
};

const runStatus = (parsed: ParsedArgs) => {
  const selection = selectTargets(parsed);
  if (selection.error != null) return fail(selection.error);
  const states: SkillState[] = [];
  for (const target of selection.targets) {
    console.log(`${target.agent}: ${target.dir}`);
    for (const line of skillStatuses(selection.skills, target)) {
      states.push(line.state);
      console.log(`  ${line.state.padEnd(STATE_WIDTH)}${line.skill}${line.mode ? ` (${line.mode})` : ''}`);
    }
  }
  console.log(STATES.map((state) => `${states.filter((item) => item === state).length} ${state}`).join(', '));
  return 0;
};

export const runSkills = (parsed: ParsedArgs) => {
  const [action] = parsed.positional;
  if (action === 'list') return runList();
  if (action === 'install') return runInstall(parsed);
  if (action === 'status') return runStatus(parsed);
  throw new Error(USAGE);
};
