import type { Bundle, ViewDef } from '@core/model';
import { z } from '@shared/lib/zod-setup';
import { describeIssues } from './describe-issues';

export const STAGES_VIEW_TYPE = 'stages';

export const StagesViewConfigSchema = z.object({
  concepts: z.array(z.string().min(1)).min(1).optional(),
});

export type StagesViewConfig = z.infer<typeof StagesViewConfigSchema>;

export type ParsedStagesConfig = { config: StagesViewConfig; error: null } | { config: null; error: string };

const parsedViews = new WeakMap<ViewDef, ParsedStagesConfig>();

export const parseStagesViewConfig = (view: ViewDef): ParsedStagesConfig => {
  const cached = parsedViews.get(view);
  if (cached) return cached;
  const { id: _id, name: _name, type: _type, tabGroup: _tabGroup, ...rest } = view;
  const parsed = StagesViewConfigSchema.safeParse(rest);
  const result: ParsedStagesConfig = parsed.success ? { config: parsed.data, error: null } : { config: null, error: describeIssues(parsed.error.issues) };
  parsedViews.set(view, result);
  return result;
};

export const checkStagesView = (view: ViewDef, bundle?: Bundle): string | null => {
  const parsed = parseStagesViewConfig(view);
  if (parsed.error != null || !bundle) return parsed.error;
  const unknown = (parsed.config.concepts ?? []).filter((id) => !bundle.concepts.some((concept) => concept.id === id));
  return unknown.length ? `concepts: ${unknown.map((id) => `“${id}”`).join(', ')} is not a concept of the project.` : null;
};
