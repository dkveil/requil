import { z } from '@shared/lib/zod-setup';

const DEFAULT_INDENT_SPACES = 2;

export const ExportRootSchema = z.object({
  key: z.string().min(1),
  kind: z.string().min(1),
  as: z.enum(['list', 'map', 'single']).default('list'),
  roots: z.boolean().default(false),
  id: z.string().optional(),
});

export const ExportDefSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  indent: z.number().int().min(0).default(DEFAULT_INDENT_SPACES),
  root: z.array(ExportRootSchema).min(1),
  ids: z.record(z.string(), z.string()).default({}),
});

export type ExportRoot = z.infer<typeof ExportRootSchema>;
export type ExportDef = z.infer<typeof ExportDefSchema>;

export const readExportDef = (bundle: { exports: Record<string, unknown> }, name: string): ExportDef => {
  const raw = bundle.exports[name];
  if (raw == null) throw new Error(`Brak eksportu „${name}” (exports/${name}.yaml).`);
  const parsed = ExportDefSchema.safeParse(raw);
  if (!parsed.success) throw new Error(`exports/${name}.yaml: ${parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`);
  return parsed.data;
};
