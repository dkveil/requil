export const SKILL_AGENTS = ['claude', 'codex'] as const;

export type SkillAgent = (typeof SKILL_AGENTS)[number];

export const ALL_SKILL_AGENTS = 'all';

export const SKILL_AGENT_DIRS: Record<SkillAgent, string> = { claude: '.claude/skills', codex: '.agents/skills' };

const isSkillAgent = (value: string): value is SkillAgent => SKILL_AGENTS.some((agent) => agent === value);

export const parseSkillAgents = (value: string | null): SkillAgent[] | null => {
  if (value == null) return ['claude'];
  if (value === ALL_SKILL_AGENTS) return [...SKILL_AGENTS];
  return isSkillAgent(value) ? [value] : null;
};
