import { parseDocument } from 'yaml';
import { splitFrontMatter } from '@core/format';
import { z } from '@shared/lib/zod-setup';

export const SkillMetaSchema = z.object({ name: z.string().min(1), description: z.string().min(1) });

export type SkillMeta = z.infer<typeof SkillMetaSchema>;

const SENTENCE_END = /\.(\s|$)/;

export const parseSkillMeta = (text: string): SkillMeta | null => {
  const { frontMatter } = splitFrontMatter(text);
  if (frontMatter == null) return null;
  const parsed = SkillMetaSchema.safeParse(parseDocument(frontMatter).toJS());
  return parsed.success ? parsed.data : null;
};

export const firstSentence = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim();
  const end = flat.search(SENTENCE_END);
  return end < 0 ? flat : flat.slice(0, end + 1);
};
