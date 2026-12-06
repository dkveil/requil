import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseSkillMeta, type SkillFiles, type SkillMeta } from '@core/skills';

export const SKILL_FILE = 'SKILL.md';

export const SKILL_TOOL_STAMP = '.requil-tool';

const SKILLS_RELATIVE_PATH = '../skills';

export type SourceSkill = { name: string; dir: string; meta: SkillMeta | null };

export const resolveSkillsRoot = (toolRoot: string) => path.resolve(toolRoot, SKILLS_RELATIVE_PATH);

const isDirectory = (target: string) => {
  try {
    return fs.statSync(target).isDirectory();
  } catch {
    return false;
  }
};

const byName = (left: { name: string }, right: { name: string }) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0);

const readSourceSkill = (root: string, name: string): SourceSkill | null => {
  const dir = path.join(root, name);
  const skillFile = path.join(dir, SKILL_FILE);
  if (!isDirectory(dir) || !fs.existsSync(skillFile)) return null;
  return { name, dir, meta: parseSkillMeta(fs.readFileSync(skillFile, 'utf8')) };
};

export const listSourceSkills = (root: string): SourceSkill[] => {
  if (!isDirectory(root)) return [];
  return fs
    .readdirSync(root)
    .map((name) => readSourceSkill(root, name))
    .filter((skill): skill is SourceSkill => !!skill)
    .sort(byName);
};

const hashFile = (file: string) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

const listFiles = (root: string, relative = ''): string[] =>
  fs.readdirSync(path.join(root, relative)).flatMap((name) => {
    const child = relative ? `${relative}/${name}` : name;
    return isDirectory(path.join(root, child)) ? listFiles(root, child) : [child];
  });

export const readSkillFiles = (dir: string): SkillFiles | null => {
  if (!isDirectory(dir)) return null;
  return Object.fromEntries(
    listFiles(dir)
      .filter((file) => file !== SKILL_TOOL_STAMP)
      .sort()
      .map((file) => [file, hashFile(path.join(dir, file))]),
  );
};
