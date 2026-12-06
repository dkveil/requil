import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  decideSkillStep,
  SKILL_AGENT_DIRS,
  skillState,
  WRITING_ACTIONS,
  type SkillAgent,
  type SkillFiles,
  type SkillInstallMode,
  type SkillState,
  type SkillStepLine,
} from '@core/skills';
import { readSkillRecord, writeSkillRecord } from './skill-record';
import { readSkillFiles, SKILL_TOOL_STAMP, type SourceSkill } from './skill-source';

export const SKILLS_HOME_ENV = 'REQUIL_HOME';

const LINK_TYPE = process.platform === 'win32' ? 'junction' : 'dir';

export type SkillTarget = { agent: SkillAgent; dir: string };

export type SkillStep = SkillStepLine & { source: string; target: string; files: SkillFiles };

export type SkillTargetPlan = SkillTarget & { steps: SkillStep[] };

export type SkillStatusLine = { skill: string; state: SkillState; mode: SkillInstallMode | null; target: string };

export const resolveSkillsHome = () => {
  const fromEnv = process.env[SKILLS_HOME_ENV];
  return fromEnv ? path.resolve(fromEnv) : os.homedir();
};

export const skillTargets = (base: string, agents: SkillAgent[]): SkillTarget[] =>
  agents.map((agent) => ({ agent, dir: path.join(base, ...SKILL_AGENT_DIRS[agent].split('/')) }));

const installedModeOf = (target: string): SkillInstallMode | null => {
  try {
    return fs.lstatSync(target).isSymbolicLink() ? 'link' : 'copy';
  } catch {
    return null;
  }
};

const inspectSkill = (skill: SourceSkill, target: string, recorded: SkillFiles | null) => {
  const installedMode = installedModeOf(target);
  const source = readSkillFiles(skill.dir) ?? {};
  const installed = installedMode ? (readSkillFiles(target) ?? {}) : null;
  return { source, installedMode, state: skillState({ source, installed, recorded }) };
};

export const skillStatuses = (skills: SourceSkill[], target: SkillTarget): SkillStatusLine[] => {
  const record = readSkillRecord(target.dir);
  return skills.map((skill) => {
    const installedAt = path.join(target.dir, skill.name);
    const { state, installedMode } = inspectSkill(skill, installedAt, record.skills[skill.name]?.files ?? null);
    return { skill: skill.name, state, mode: installedMode, target: installedAt };
  });
};

export const planSkillTarget = (skills: SourceSkill[], target: SkillTarget, mode: SkillInstallMode, force: boolean): SkillTargetPlan => {
  const record = readSkillRecord(target.dir);
  const steps = skills.map((skill): SkillStep => {
    const installedAt = path.join(target.dir, skill.name);
    const { source, state, installedMode } = inspectSkill(skill, installedAt, record.skills[skill.name]?.files ?? null);
    const decision = decideSkillStep({ state, installedMode, mode, force });
    return { ...decision, skill: skill.name, mode, source: skill.dir, target: installedAt, files: source };
  });
  return { ...target, steps };
};

const removeInstalled = (target: string) => {
  const mode = installedModeOf(target);
  if (mode === 'link') fs.unlinkSync(target);
  if (mode === 'copy') fs.rmSync(target, { recursive: true, force: true });
};

const writeStep = (step: SkillStep) => {
  if (step.mode === 'link') {
    removeInstalled(step.target);
    fs.symlinkSync(step.source, step.target, LINK_TYPE);
    return;
  }
  const temp = `${step.target}.requil-${process.pid}.tmp`;
  fs.rmSync(temp, { recursive: true, force: true });
  fs.cpSync(step.source, temp, { recursive: true, dereference: true });
  removeInstalled(step.target);
  fs.renameSync(temp, step.target);
};

const BACKSLASH_PATTERN = /\\/g;
const TRAILING_SLASH_PATTERN = /\/+$/;

const toolStampText = (toolRoot: string) => `${path.resolve(toolRoot).replace(BACKSLASH_PATTERN, '/').replace(TRAILING_SLASH_PATTERN, '')}\n`;

const writeToolStamp = (step: SkillStep, toolRoot: string) => {
  if (step.mode !== 'copy') return;
  fs.writeFileSync(path.join(step.target, SKILL_TOOL_STAMP), toolStampText(toolRoot), 'utf8');
};

export const applySkillTarget = (plan: SkillTargetPlan, toolRoot: string) => {
  const recorded = plan.steps.filter((step) => step.action !== 'refuse');
  if (!recorded.length) return;
  fs.mkdirSync(plan.dir, { recursive: true });
  const record = readSkillRecord(plan.dir);
  for (const step of recorded) {
    if (WRITING_ACTIONS.includes(step.action)) writeStep(step);
    writeToolStamp(step, toolRoot);
    record.skills[step.skill] = { files: step.files };
  }
  writeSkillRecord(plan.dir, record);
};
