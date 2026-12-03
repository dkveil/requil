import type { BlueprintPlugin, Importer, PluginLogic, RendererComponent, Rule, ViewComponent } from '@core/model';
import { z } from '@shared/lib/zod-setup';

const isComponentLike = (value: unknown) => typeof value === 'function' || (typeof value === 'object' && value != null);

const ComponentSchema = <T>() => z.custom<T>(isComponentLike, { message: 'expected a React component' });

const RuleSchema = z.custom<Rule>(
  (value) => typeof value === 'object' && value != null && 'id' in value && 'check' in value && typeof value.check === 'function',
  { message: 'a rule needs { id, check }' },
);

const ImporterSchema = z.custom<Importer>(
  (value) => typeof value === 'object' && value != null && 'id' in value && 'run' in value && typeof value.run === 'function',
  { message: 'an importer needs { id, title, describe, run }' },
);

export const PluginLogicSchema = z.object({
  rules: z.array(RuleSchema).optional(),
  importers: z.array(ImporterSchema).optional(),
});

export const BlueprintPluginSchema = PluginLogicSchema.extend({
  id: z.string().min(1),
  renderers: z.record(z.string(), ComponentSchema<RendererComponent>()).optional(),
  views: z.record(z.string(), ComponentSchema<ViewComponent>()).optional(),
});

type Issues = { path: PropertyKey[]; message: string }[];

const describe = (issues: Issues, root: string) => issues.map((issue) => `${issue.path.map(String).join('.') || root}: ${issue.message}`).join('; ');

export const parseBlueprintPlugin = (value: unknown): { plugin: BlueprintPlugin; error: null } | { plugin: null; error: string } => {
  const parsed = BlueprintPluginSchema.safeParse(value);
  if (!parsed.success) return { plugin: null, error: describe(parsed.error.issues, 'plugin') };
  return { plugin: parsed.data, error: null };
};

export const parsePluginLogic = (value: unknown): { logic: PluginLogic; error: null } | { logic: null; error: string } => {
  const parsed = PluginLogicSchema.safeParse(value);
  if (!parsed.success) return { logic: null, error: describe(parsed.error.issues, 'rules.ts') };
  return { logic: parsed.data, error: null };
};
