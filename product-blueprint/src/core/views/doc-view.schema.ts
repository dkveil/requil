import { z } from '@shared/lib/zod-setup';
import { TemplateSourceSchema } from '@core/template';

const DEFAULT_BADGE_CLASS = 'badge';
const DEFAULT_LINK_SEPARATOR = '.';
const DEFAULT_LIST_SEPARATOR = ' ';
const DEFAULT_LIST_TEXT = '{$item}';
const DEFAULT_HEADING_LEVEL = 1;
const MAX_HEADING_LEVEL = 6;

const ClassFromSchema = z.object({
  field: z.string(),
  prefix: z.string().default(''),
  map: z.record(z.string(), z.string()).optional(),
});

const TextPartSchema = z.object({ type: z.literal('text'), text: TemplateSourceSchema });

const CodePartSchema = z.object({
  type: z.literal('code'),
  text: TemplateSourceSchema,
  before: z.string().default(''),
  maxLength: z.number().int().positive().optional(),
  optional: z.boolean().default(false),
});

const SmallPartSchema = z.object({ type: z.literal('small'), text: TemplateSourceSchema, optional: z.boolean().default(false) });

const BadgePartSchema = z.object({
  type: z.literal('badge'),
  field: z.string(),
  label: z.enum(['enum', 'value']).default('enum'),
  className: z.string().default(DEFAULT_BADGE_CLASS),
  prefix: z.string().default(''),
  map: z.record(z.string(), z.string()).optional(),
});

const LinkPartSchema = z.object({ type: z.literal('link'), field: z.string(), separator: z.string().default(DEFAULT_LIST_SEPARATOR) });

const PartSchema = z.discriminatedUnion('type', [TextPartSchema, CodePartSchema, SmallPartSchema, BadgePartSchema, LinkPartSchema]);

const TableColumnSchema = z.object({ header: z.string().optional(), cell: z.array(PartSchema).default([]) });

const TableConfigSchema = z.object({
  items: z.string(),
  className: z.string().optional(),
  rowClass: ClassFromSchema.optional(),
  columns: z.array(TableColumnSchema).min(1),
});

const ListConfigSchema = z.object({ items: z.string(), className: z.string().optional(), text: TemplateSourceSchema.default(DEFAULT_LIST_TEXT) });

const HeadingBlockSchema = z.object({
  type: z.literal('heading'),
  text: TemplateSourceSchema,
  level: z.number().int().min(DEFAULT_HEADING_LEVEL).max(MAX_HEADING_LEVEL).default(DEFAULT_HEADING_LEVEL),
});

const ParagraphBlockSchema = z.object({ type: z.literal('paragraph'), text: TemplateSourceSchema, className: z.string().optional() });

const ChipsBlockSchema = z.object({ type: z.literal('chips'), items: z.string(), className: z.string().optional(), parts: z.array(PartSchema).min(1) });

const StepsBlockSchema = z.object({
  type: z.literal('steps'),
  items: z.string(),
  className: z.string().optional(),
  title: TemplateSourceSchema,
  text: TemplateSourceSchema.optional(),
  note: TemplateSourceSchema.optional(),
});

const FilterOptionSchema = z.object({ value: z.string(), label: TemplateSourceSchema, all: z.boolean().default(false) });

const FiltersBlockSchema = z.object({
  type: z.literal('filters'),
  id: z.string(),
  items: z.string(),
  field: z.string(),
  attribute: z.string(),
  className: z.string().optional(),
  options: z.array(FilterOptionSchema).min(1),
});

const CardTagSchema = z.object({
  field: z.string(),
  map: z.record(z.string(), z.string()).default({}),
  fallback: z.string().default(''),
  className: z.string().optional(),
});

const CardLinksSchema = z.object({
  field: z.string(),
  prefix: z.string().default(''),
  separator: z.string().default(DEFAULT_LIST_SEPARATOR),
  className: z.string().optional(),
});

const CardsBlockSchema = z.object({
  type: z.literal('cards'),
  items: z.string(),
  filter: z.string().optional(),
  className: z.string().optional(),
  classFrom: ClassFromSchema.optional(),
  tag: CardTagSchema.optional(),
  title: TemplateSourceSchema,
  badge: BadgePartSchema.omit({ type: true }).optional(),
  text: TemplateSourceSchema.optional(),
  links: CardLinksSchema.optional(),
  table: TableConfigSchema.optional(),
  list: ListConfigSchema.optional(),
});

const TableBlockSchema = TableConfigSchema.extend({ type: z.literal('table') });

const ListBlockSchema = ListConfigSchema.extend({ type: z.literal('list') });

const ContentBlockSchema = z.discriminatedUnion('type', [
  HeadingBlockSchema,
  ParagraphBlockSchema,
  ChipsBlockSchema,
  StepsBlockSchema,
  FiltersBlockSchema,
  CardsBlockSchema,
  TableBlockSchema,
  ListBlockSchema,
]);

const SectionBlockSchema = z.object({
  type: z.literal('section'),
  title: TemplateSourceSchema,
  className: z.string().optional(),
  when: z.string().optional(),
  blocks: z.array(ContentBlockSchema).default([]),
});

const BlockSchema = z.discriminatedUnion('type', [SectionBlockSchema, ...ContentBlockSchema.options]);

const LinkConfigSchema = z.object({
  kind: z.string(),
  view: z.string().optional(),
  attribute: z.string(),
  className: z.string().optional(),
  separator: z.string().default(DEFAULT_LINK_SEPARATOR),
  empty: z.string().default(''),
});

export const DocViewConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  layer: z.string(),
  page: z.string(),
  source: z.object({ kind: z.string(), id: z.string() }),
  link: LinkConfigSchema.optional(),
  blocks: z.array(BlockSchema).default([]),
  empty: z.array(BlockSchema).default([]),
});

export type DocViewConfig = z.infer<typeof DocViewConfigSchema>;
export type DocBlock = z.infer<typeof BlockSchema>;
export type DocContentBlock = z.infer<typeof ContentBlockSchema>;
export type DocSectionBlock = z.infer<typeof SectionBlockSchema>;
export type DocChipsBlock = z.infer<typeof ChipsBlockSchema>;
export type DocStepsBlock = z.infer<typeof StepsBlockSchema>;
export type DocFiltersBlock = z.infer<typeof FiltersBlockSchema>;
export type DocCardsBlock = z.infer<typeof CardsBlockSchema>;
export type DocTableConfig = z.infer<typeof TableConfigSchema>;
export type DocListConfig = z.infer<typeof ListConfigSchema>;
export type DocPart = z.infer<typeof PartSchema>;
export type DocBadge = z.infer<typeof BadgePartSchema>;
export type DocClassFrom = z.infer<typeof ClassFromSchema>;
export type DocLinkConfig = z.infer<typeof LinkConfigSchema>;
export type DocTemplate = z.infer<typeof TemplateSourceSchema>;
