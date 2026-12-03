import { TemplateSourceSchema } from '@core/template';
import { z } from '@shared/lib/zod-setup';

const SwitchFieldsSchema = z
  .object({
    name: z.string().default('name'),
    short: z.string().default('short'),
    group: z.string().default('group'),
    choice: z.string().default('choice'),
    default: z.string().default('default'),
    requires: z.string().default('requires'),
  })
  .prefault({});

const ChoicesSchema = z.object({
  kind: z.string(),
  name: z.string().default('name'),
});

const DefaultChangesSchema = z.object({
  kind: z.string(),
  rev: z.string().default('rev'),
  enable: z.string().default('enable'),
  enableIfAny: z.string().default('enableIfAny'),
});

const OverlayImpactSchema = z.object({
  group: z.string(),
  text: TemplateSourceSchema,
  per: z.enum(['entity', 'item']).default('item'),
});

const AddOverlaySchema = z.object({
  id: z.string(),
  op: z.literal('add'),
  source: z.string(),
  kind: z.string(),
  lists: z.array(z.string()).default([]),
  stamp: z.array(z.string()).default([]),
  impact: OverlayImpactSchema.optional(),
});

const MergeOverlaySchema = z.object({
  id: z.string(),
  op: z.literal('merge'),
  source: z.string(),
  kind: z.string(),
  lists: z.array(z.string()).min(1),
  impact: OverlayImpactSchema.optional(),
});

const ExtendOverlaySchema = z.object({
  id: z.string(),
  op: z.literal('extend'),
  source: z.string(),
  kind: z.string(),
  list: z.string(),
  impact: OverlayImpactSchema.optional(),
});

const RemoveOverlaySchema = z.object({
  id: z.string(),
  op: z.literal('remove'),
  source: z.string(),
  kind: z.string(),
  list: z.string(),
  match: z.string(),
  impact: OverlayImpactSchema.optional(),
});

export const OverlaySchema = z.discriminatedUnion('op', [
  AddOverlaySchema,
  MergeOverlaySchema,
  ExtendOverlaySchema,
  RemoveOverlaySchema,
]);

const CostCounterSchema = z.object({
  overlay: z.string(),
  sign: z.string().default(''),
  forms: z.tuple([z.string(), z.string(), z.string()]),
});

const CostSchema = z.object({
  counters: z.array(CostCounterSchema).default([]),
  separator: z.string().default(' · '),
  empty: z.string().default(''),
  nothingEnabled: z.string().default(''),
});

const OpenQuestionsSchema = z.object({
  field: z.string(),
  decisions: z
    .object({
      kind: z.string(),
      related: z.string(),
      line: TemplateSourceSchema,
      foundationLine: TemplateSourceSchema,
    })
    .optional(),
  labels: z.record(z.string(), z.string()).default({}),
});

const ImpactGroupSchema = z.object({
  id: z.string(),
  title: z.string(),
  empty: z.string().optional(),
});

const ImpactRuleSchema = z.object({
  group: z.string(),
  items: z.union([z.string(), z.array(z.string())]).optional(),
  when: TemplateSourceSchema.optional(),
  unless: TemplateSourceSchema.optional(),
});

const ImpactScanSchema = z.object({
  kind: z.string(),
  skipIf: z.string().optional(),
  scopes: z.array(z.string()).default([]),
  rules: z.array(ImpactRuleSchema).default([]),
});

const ImpactSchema = z.object({
  groups: z.array(ImpactGroupSchema).default([]),
  scans: z.array(ImpactScanSchema).default([]),
});

const PanelSchema = z
  .object({
    groupCounter: z.enum(['auto', 'enabled']).default('auto'),
  })
  .prefault({});

export const SwitchesConfigSchema = z.object({
  kind: z.string(),
  fields: SwitchFieldsSchema,
  choices: ChoicesSchema.optional(),
  defaultChanges: DefaultChangesSchema.optional(),
  overlays: z.array(OverlaySchema).default([]),
  cost: CostSchema.prefault({}),
  open: OpenQuestionsSchema.optional(),
  impact: ImpactSchema.prefault({}),
  panel: PanelSchema,
});

export type SwitchesConfig = z.infer<typeof SwitchesConfigSchema>;
export type Overlay = z.infer<typeof OverlaySchema>;
export type OverlayImpact = z.infer<typeof OverlayImpactSchema>;
export type ImpactRule = z.infer<typeof ImpactRuleSchema>;
export type ImpactScan = z.infer<typeof ImpactScanSchema>;
export type CostCounter = z.infer<typeof CostCounterSchema>;
export type Template = z.infer<typeof TemplateSourceSchema>;
