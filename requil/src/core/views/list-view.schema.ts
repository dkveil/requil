import type { ViewDef } from '@core/model';
import { z } from '@shared/lib/zod-setup';
import { describeIssues } from './describe-issues';
import { TemplateSourceSchema } from '@core/template';

const ColumnSchema = z.object({
  label: z.string(),
  field: z.string().optional(),
  template: TemplateSourceSchema.optional(),
  source: z.enum(['id', 'kind']).optional(),
  mono: z.boolean().default(false),
  wide: z.boolean().default(false),
});

export const ListFilterSchema = z.object({ field: z.string().min(1), label: z.string() });

const SortSchema = z.object({ column: z.number().int().min(0), dir: z.enum(['asc', 'desc']).default('asc') });

export const CommonKeysSchema = z.object({ state: z.string().default('state'), evidence: z.string().default('evidence') });

const LabelsSchema = z.object({
  kind: z.string().default('Kind'),
  state: z.string().default('State'),
  evidence: z.string().default('Evidence'),
  search: z.string().default('Search…'),
  all: z.string().default('All'),
  none: z.string().default('None'),
  empty: z.string().default('No items match the selected filters.'),
  pick: z.string().default('Select an item from the list to see its details.'),
  backrefs: z.string().default('Referenced by'),
  edit: z.string().default('Edit'),
  delete: z.string().default('Delete'),
  addedBy: z.string().default('Added by'),
  readOnly: z.string().default('read-only'),
  count: z.string().default('items'),
});

export const ListViewConfigSchema = z.object({
  kinds: z.array(z.string().min(1)).min(1),
  columns: z.array(ColumnSchema).default([{ label: 'Id', source: 'id', mono: true, wide: false }]),
  title: TemplateSourceSchema.default('{id}'),
  subtitle: TemplateSourceSchema.optional(),
  filters: z.array(ListFilterSchema).default([]),
  sort: SortSchema.optional(),
  stateFilter: z.boolean().default(true),
  editable: z.boolean().default(true),
  common: CommonKeysSchema.default({ state: 'state', evidence: 'evidence' }),
  labels: LabelsSchema.default(LabelsSchema.parse({})),
  detailsWidth: z.number().positive().default(380),
});

export type ListViewConfig = z.infer<typeof ListViewConfigSchema>;

export type ListColumn = z.infer<typeof ColumnSchema>;

export type ListFilter = z.infer<typeof ListFilterSchema>;

export type ListLabels = z.infer<typeof LabelsSchema>;

export type TemplateSource = z.infer<typeof TemplateSourceSchema>;

export type ParsedListConfig = { config: ListViewConfig; error: null } | { config: null; error: string };

export const parseListViewConfig = (view: ViewDef): ParsedListConfig => {
  const { id: _id, name: _name, type: _type, ...rest } = view;
  const parsed = ListViewConfigSchema.safeParse(rest);
  if (parsed.success) return { config: parsed.data, error: null };
  return { config: null, error: describeIssues(parsed.error.issues) };
};
