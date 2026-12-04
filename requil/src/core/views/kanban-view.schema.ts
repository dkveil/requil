import { COMMON_STATES, type Bundle, type EnumValue, type ViewDef } from '@core/model';
import { TemplateSourceSchema } from '@core/template';
import { z } from '@shared/lib/zod-setup';
import { describeIssues } from './describe-issues';
import { CommonKeysSchema, ListFilterSchema } from './list-view.schema';

const DEFAULT_TITLE = ['{name}', '{title}', '{id}'];

const KanbanCardSchema = z.object({
  title: TemplateSourceSchema.default(DEFAULT_TITLE),
  fields: z.array(z.string().min(1)).default([]),
  meta: TemplateSourceSchema.optional(),
});

const KanbanLabelsSchema = z.object({
  search: z.string().default('Search…'),
  all: z.string().default('All'),
  none: z.string().default('None'),
  state: z.string().default('State'),
  count: z.string().default('items'),
  noStatus: z.string().default('No status'),
  new: z.string().default('New'),
  moveTo: z.string().default('Move to'),
  empty: z.string().default('Nothing here'),
});

export const KanbanViewConfigSchema = z.object({
  kind: z.string().min(1),
  field: z.string().min(1).default('state'),
  columns: z.array(z.string().min(1)).min(1).optional(),
  card: KanbanCardSchema.prefault({}),
  filters: z.array(ListFilterSchema).default([]),
  stateFilter: z.boolean().default(false),
  editable: z.boolean().default(true),
  common: CommonKeysSchema.default({ state: 'state', evidence: 'evidence' }),
  labels: KanbanLabelsSchema.prefault({}),
});

export type KanbanViewConfig = z.infer<typeof KanbanViewConfigSchema>;

export type KanbanLabels = z.infer<typeof KanbanLabelsSchema>;

export type KanbanColumnDef = { value: string; label: string };

export type KanbanField = { columns: KanbanColumnDef[]; values: string[]; isRequired: boolean };

export type ParsedKanbanConfig = { config: KanbanViewConfig; error: null } | { config: null; error: string };

export const parseKanbanViewConfig = (view: ViewDef): ParsedKanbanConfig => {
  const { id: _id, name: _name, type: _type, tabGroup: _tabGroup, ...rest } = view;
  const parsed = KanbanViewConfigSchema.safeParse(rest);
  if (parsed.success) return { config: parsed.data, error: null };
  return { config: null, error: describeIssues(parsed.error.issues) };
};

const fieldValues = (config: KanbanViewConfig, bundle: Bundle): { values: EnumValue[]; isRequired: boolean } | string => {
  const kind = bundle.kinds[config.kind];
  if (!kind) return `kind: there is no kind “${config.kind}”.`;
  const def = kind.fields[config.field];
  if (def?.type === 'enum') return { values: def.values, isRequired: !!def.required };
  if (!def && config.field === config.common.state) return { values: COMMON_STATES.map((value) => ({ value })), isRequired: false };
  return `field: “${config.field}” is not an enum field of kind ${config.kind} (nor the common field ${config.common.state}).`;
};

export const resolveKanbanField = (config: KanbanViewConfig, bundle: Bundle): KanbanField | string => {
  const resolved = fieldValues(config, bundle);
  if (typeof resolved === 'string') return resolved;
  const unknown = (config.columns ?? []).filter((value) => !resolved.values.some((item) => item.value === value));
  if (unknown.length) return `columns: ${unknown.map((value) => `“${value}”`).join(', ')} not among the values of ${config.field}.`;
  const byValue = new Map(resolved.values.map((item) => [item.value, item]));
  const order = config.columns ?? resolved.values.map((item) => item.value);
  const columns = order.flatMap((value) => {
    const item = byValue.get(value);
    return item ? [{ value, label: item.label ?? value }] : [];
  });
  return { columns, values: resolved.values.map((item) => item.value), isRequired: resolved.isRequired };
};

export const checkKanbanView = (view: ViewDef, bundle?: Bundle): string | null => {
  const parsed = parseKanbanViewConfig(view);
  if (parsed.error != null || !bundle) return parsed.error;
  const resolved = resolveKanbanField(parsed.config, bundle);
  return typeof resolved === 'string' ? resolved : null;
};
