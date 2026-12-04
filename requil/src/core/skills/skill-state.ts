export type SkillFiles = Record<string, string>;

export type SkillState = 'up to date' | 'behind' | 'differs' | 'missing';

export type SkillInstallMode = 'copy' | 'link';

export const sameSkillFiles = (left: SkillFiles, right: SkillFiles) => {
  const leftNames = Object.keys(left).sort();
  const rightNames = Object.keys(right).sort();
  if (leftNames.length !== rightNames.length) return false;
  return leftNames.every((name, index) => name === rightNames[index] && left[name] === right[name]);
};

export type SkillStateInput = { source: SkillFiles; installed: SkillFiles | null; recorded: SkillFiles | null };

export const skillState = ({ source, installed, recorded }: SkillStateInput): SkillState => {
  if (!installed) return 'missing';
  if (sameSkillFiles(source, installed)) return 'up to date';
  return recorded && sameSkillFiles(recorded, installed) ? 'behind' : 'differs';
};
