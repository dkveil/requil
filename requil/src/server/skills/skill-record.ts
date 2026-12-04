import fs from 'node:fs';
import path from 'node:path';
import { z } from '@shared/lib/zod-setup';

export const SKILL_RECORD_FILE = '.requil-skills.json';

const SkillRecordSchema = z.object({
  skills: z.record(z.string(), z.object({ files: z.record(z.string(), z.string()) })),
});

export type SkillRecord = z.infer<typeof SkillRecordSchema>;

const emptyRecord = (): SkillRecord => ({ skills: {} });

export const readSkillRecord = (dir: string): SkillRecord => {
  const file = path.join(dir, SKILL_RECORD_FILE);
  if (!fs.existsSync(file)) return emptyRecord();
  try {
    const parsed = SkillRecordSchema.safeParse(JSON.parse(fs.readFileSync(file, 'utf8')));
    return parsed.success ? parsed.data : emptyRecord();
  } catch {
    return emptyRecord();
  }
};

export const writeSkillRecord = (dir: string, record: SkillRecord) => {
  fs.writeFileSync(path.join(dir, SKILL_RECORD_FILE), `${JSON.stringify(record, null, 2)}\n`, 'utf8');
};
