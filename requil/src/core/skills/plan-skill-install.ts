import type { SkillInstallMode, SkillState } from './skill-state';

export type SkillAction = 'create' | 'update' | 'replace' | 'keep' | 'refuse';

export type SkillStepInput = { state: SkillState; installedMode: SkillInstallMode | null; mode: SkillInstallMode; force: boolean };

export type SkillDecision = { action: SkillAction; reason: string };

export const WRITING_ACTIONS: SkillAction[] = ['create', 'update', 'replace'];

export const decideSkillStep = ({ state, installedMode, mode, force }: SkillStepInput): SkillDecision => {
  if (state === 'missing') return { action: 'create', reason: 'not installed' };
  if (state === 'up to date') {
    if (installedMode === mode) return { action: 'keep', reason: 'up to date' };
    return { action: 'replace', reason: `up to date, switching to a ${mode}` };
  }
  if (state === 'behind') return { action: 'update', reason: 'behind the repository, not edited since the last install' };
  if (force) return { action: 'replace', reason: 'differs from the repository, overwritten with --force' };
  return { action: 'refuse', reason: 'differs from the repository; use --force to overwrite' };
};

export type SkillStepLine = { action: SkillAction; skill: string; mode: SkillInstallMode; reason: string };

const ACTION_WIDTH = 8;

export const formatSkillStep = ({ action, skill, mode, reason }: SkillStepLine) => `  ${action.padEnd(ACTION_WIDTH)}${skill} (${mode}): ${reason}`;

export const summarizeSkillSteps = (actions: SkillAction[]) => {
  const count = (action: SkillAction) => actions.filter((item) => item === action).length;
  return `created ${count('create')}, updated ${count('update')}, replaced ${count('replace')}, kept ${count('keep')}, refused ${count('refuse')}`;
};
