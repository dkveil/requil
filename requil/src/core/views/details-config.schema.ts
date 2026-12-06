import { z } from '@shared/lib/zod-setup';
import { TemplateSourceSchema } from '@core/template';
import { MapPanelLabelsSchema } from './map-panel-labels';

const DATA_ATTRIBUTE = /^data-[a-z][a-z0-9-]*$/;

const HiddenLabelsSchema = z.object({
  on: z.string(),
  off: z.string(),
});

const CloseSchema = z.object({
  title: z.string().default('Close'),
  label: z.string().default('Close details'),
});

const CloseOverrideSchema = z.object({ title: z.string().optional(), label: z.string().optional() });

const TextBlockSchema = z.object({
  type: z.literal('text'),
  text: TemplateSourceSchema,
  title: z.string().optional(),
  tag: z.enum(['p', 'div']).default('p'),
  className: z.string().optional(),
  hideEmpty: z.boolean().default(false),
});

const ListItemSchema = z.object({
  bold: TemplateSourceSchema,
  text: TemplateSourceSchema.default(''),
});

const ListBlockSchema = z.object({
  type: z.literal('list'),
  field: z.string(),
  title: z.string().optional(),
  className: z.string().optional(),
  item: ListItemSchema.optional(),
  hideEmpty: z.boolean().default(false),
});

const ImpactBlockSchema = z.object({
  type: z.literal('impact'),
  groups: z.array(z.string()).optional(),
});

const SectionsBlockSchema = z.object({
  type: z.literal('sections'),
});

const ScalarsBlockSchema = z.object({
  type: z.literal('scalars'),
  title: z.string().optional(),
  exclude: z.array(z.string()).default([]),
});

const CardBlockSchema = z.discriminatedUnion('type', [TextBlockSchema, ListBlockSchema]);

const BackrefsBlockSchema = z.object({
  type: z.literal('backrefs'),
  kind: z.string(),
  field: z.string(),
  title: z.string().optional(),
  className: z.string().optional(),
  blocks: z.array(CardBlockSchema).default([]),
});

const LinkSourceSchema = z.object({
  field: z.string(),
  kind: z.string(),
  mode: z.enum(['details', 'go']).default('details'),
  text: TemplateSourceSchema.default(['{name}', '{id}']),
  className: z.string().optional(),
});

const LinksBlockSchema = z.object({
  type: z.literal('links'),
  title: z.string().optional(),
  sources: z.array(LinkSourceSchema).default([]),
});

const RelationsBlockSchema = z.object({
  type: z.literal('relations'),
  title: z.string().optional(),
  limit: z.number().int().positive().default(12),
  mentions: z.boolean().default(true),
});

export const DEFAULT_RELATION_LABELS: Record<string, string> = {
  ref: 'reference',
  child: 'hierarchy',
  key: 'map key',
  item: 'list item',
  embed: 'embed',
  when: 'condition',
  unless: 'excluding condition',
  link: 'link',
  mention: 'mention',
};

const RelationsLabelsSchema = z
  .object({
    title: z.string().default('Relations'),
    outgoing: z.string().default('Points to'),
    incoming: z.string().default('Referenced by'),
    mentions: z.string().default('Mentions'),
    more: TemplateSourceSchema.default('and {count} more'),
    broken: z.string().default('no such entity'),
    rels: z.record(z.string(), z.string()).default({}),
  })
  .prefault({});

export const DetailsBlockSchema = z.discriminatedUnion('type', [
  TextBlockSchema,
  ListBlockSchema,
  ImpactBlockSchema,
  SectionsBlockSchema,
  ScalarsBlockSchema,
  BackrefsBlockSchema,
  LinksBlockSchema,
  RelationsBlockSchema,
]);

const KindLayoutSchema = z.object({
  title: TemplateSourceSchema.default(['{name}', '{title}', '{id}']),
  subtitle: TemplateSourceSchema.optional(),
  close: CloseOverrideSchema.optional(),
  blocks: z.array(DetailsBlockSchema).default([]),
});

const LinkTargetSchema = z.object({
  view: z.string().optional(),
  attribute: z.string().regex(DATA_ATTRIBUTE).default('data-go'),
  label: z.string().optional(),
  hidden: HiddenLabelsSchema.optional(),
});

const SwitchesPanelSchema = z
  .object({
    title: z.string().default('Switches'),
    close: z
      .object({
        title: z.string().default('Collapse'),
        label: z.string().default('Collapse panel'),
      })
      .prefault({}),
    details: z.string().default('Details'),
    detailsLabel: TemplateSourceSchema.default('Details: {name}'),
    openTotal: z.string().default('Open questions:'),
    balance: z.string().default('Balance:'),
    copy: z.string().default('Copy choices'),
    copied: z.string().default('Copied'),
    copyKey: z.string().default('switches'),
    map: MapPanelLabelsSchema,
  })
  .prefault({});

const OpenQuestionsSchema = z
  .object({
    title: z.string().optional(),
    summary: TemplateSourceSchema.optional(),
    foundation: z.string().optional(),
    close: CloseOverrideSchema.optional(),
    link: z.string().default('details'),
    groupClass: z.string().default('go'),
    foundationClass: z.string().default('go'),
  })
  .prefault({});

export const DetailsConfigSchema = z.object({
  close: CloseSchema.prefault({}),
  hidden: HiddenLabelsSchema.default({ on: 'out of view', off: 'after enabling' }),
  scalarsTitle: z.string().default('Fields'),
  links: z.record(z.string(), LinkTargetSchema).default({}),
  switches: SwitchesPanelSchema,
  openQuestions: OpenQuestionsSchema,
  kinds: z.record(z.string(), KindLayoutSchema).default({}),
  relations: RelationsLabelsSchema,
});

export type DetailsConfig = z.infer<typeof DetailsConfigSchema>;
export type DetailsBlockConfig = z.infer<typeof DetailsBlockSchema>;
export type CardBlockConfig = z.infer<typeof CardBlockSchema>;
export type TextBlockConfig = z.infer<typeof TextBlockSchema>;
export type ListBlockConfig = z.infer<typeof ListBlockSchema>;
export type BackrefsBlockConfig = z.infer<typeof BackrefsBlockSchema>;
export type LinksBlockConfig = z.infer<typeof LinksBlockSchema>;
export type RelationsBlockConfig = z.infer<typeof RelationsBlockSchema>;
export type RelationsLabels = z.infer<typeof RelationsLabelsSchema>;
export type LinkSourceConfig = z.infer<typeof LinkSourceSchema>;
export type KindLayoutConfig = z.infer<typeof KindLayoutSchema>;
export type LinkTargetConfig = z.infer<typeof LinkTargetSchema>;
export type SwitchesPanelConfig = z.infer<typeof SwitchesPanelSchema>;
export type OpenQuestionsConfig = z.infer<typeof OpenQuestionsSchema>;
export type CloseConfig = z.infer<typeof CloseSchema>;
export type Template = z.infer<typeof TemplateSourceSchema>;
