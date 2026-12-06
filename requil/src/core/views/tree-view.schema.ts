import type { ViewDef } from '@core/model';
import { z } from '@shared/lib/zod-setup';
import { describeIssues } from './describe-issues';
import { TemplateSourceSchema } from '@core/template';
import { PlanDialogLabelsSchema, StepDialogLabelsSchema, TransitionDialogLabelsSchema } from './dialog-labels';

const FieldPathSchema = z.string().min(1);

const NodeKindObjectSchema = z.object({
  kind: FieldPathSchema,
  title: TemplateSourceSchema.optional(),
  text: TemplateSourceSchema.optional(),
  caption: TemplateSourceSchema.optional(),
  index: TemplateSourceSchema.optional(),
});

export type TreeNodeKind = z.infer<typeof NodeKindObjectSchema>;

const NodeKindSchema = z.union([FieldPathSchema.transform((kind): TreeNodeKind => ({ kind })), NodeKindObjectSchema]);

const VariantSchema = z.object({ field: FieldPathSchema, diamond: z.array(z.string()).default([]) });

const AliasSchema = z.object({
  anchor: z.string().min(1),
  switch: z.string().min(1),
  on: z.string().min(1),
  off: z.string().min(1),
});

const AnchorsSchema = z.object({
  field: FieldPathSchema,
  goto: FieldPathSchema.optional(),
  aliases: z.array(AliasSchema).default([]),
  draw: z.enum(['stub', 'link']).default('stub'),
});

const ScopeSchema = z.object({ field: FieldPathSchema });

const GroupSchema = z.object({
  field: FieldPathSchema,
  kind: FieldPathSchema,
  name: TemplateSourceSchema.default(['{name}', '{id}']),
  color: TemplateSourceSchema.optional(),
  owner: TemplateSourceSchema.optional(),
  own: z.string().min(1).optional(),
});

const ScreenSchema = z.object({
  field: FieldPathSchema,
  renderer: z.string().min(1),
  title: FieldPathSchema.optional(),
});

const NotesSchema = z.object({ list: FieldPathSchema, text: TemplateSourceSchema });

const ChipLinkSchema = z.object({
  field: FieldPathSchema,
  kind: z.string().min(1),
  view: z.string().optional(),
  attribute: z.string().min(1),
});

const ChipSectionSchema = z.object({
  title: z.string(),
  list: FieldPathSchema,
  label: TemplateSourceSchema,
  text: TemplateSourceSchema.default(''),
  dot: TemplateSourceSchema.default(''),
  link: ChipLinkSchema.optional(),
});

const EffectsSchema = z.object({
  list: FieldPathSchema,
  title: z.string(),
  group: FieldPathSchema.optional(),
  name: TemplateSourceSchema,
  text: TemplateSourceSchema.default(''),
});

const TouchSchema = z.object({ list: FieldPathSchema, group: FieldPathSchema });

const ModeLabelsSchema = z.object({
  auto: z.string().default('Auto'),
  compact: z.string().default('Compact'),
  full: z.string().default('Full'),
});

const LabelsSchema = z.object({
  transition: z.string().default('Link'),
  from: z.string().default('From'),
  to: z.string().default('To'),
  index: z.string().default('Index'),
  all: z.string().default('All'),
  focusHeading: TemplateSourceSchema.default(['Only: {title}']),
  modesTitle: z.string().default('View'),
  modesAria: z.string().default('Node view'),
  modes: ModeLabelsSchema.prefault({}),
  thumbs: z.string().default('Thumbnails on the diagram'),
  variantsLegend: z.string().default('Node kinds'),
  groupsLegend: z.string().default('Groups'),
  close: z.string().default('Close'),
  closeAria: z.string().default('Close details'),
  hide: z.string().default('Hide'),
  showAll: z.string().default('Show all'),
  legend: z.string().default('Legend'),
  joinPaths: z.string().default('Join paths'),
  leadsTo: z.string().default('Leads to'),
  reachedFrom: z.string().default('Reached from'),
  wholeBranch: z.string().default('Whole branch'),
  scopeStart: z.string().default('Starts its own scope'),
  planArea: z.string().default('Plan this area…'),
  rowMenu: z.string().default('More'),
  built: z.string().default('Built'),
  dimUnbuilt: z.string().default('Dim what is not built'),
  onlyBuilt: z.string().default('Only what is built'),
  onlyBuiltLocked: z.string().default('On while the map panel shows only the current state'),
  builtHint: z.string().default('Marks this step as built without evidence; check warns until an agent adds the evidence'),
  builtPrompt: z.string().default('Copy prompt: mark as built after merge'),
  builtPromptHint: z.string().default('For your coding agent: check each planned step in the code and mark what exists as built'),
  copied: z.string().default('Copied'),
  stageActions: z.string().default('Actions for stage'),
  addStagesTab: z.string().default('Add a Stages tab'),
  planDialog: PlanDialogLabelsSchema.prefault({}),
  stepDialog: StepDialogLabelsSchema.prefault({}),
  transitionDialog: TransitionDialogLabelsSchema.prefault({}),
  lifted: z.string().default('Reached through a link in this stage; its place in the tree comes in a later stage'),
  planMarks: z.string().default('Plan marks'),
  plansLegend: z.string().default('Plan'),
  noStage: z.string().default('No stage'),
  planStages: z.string().default('Plan stages…'),
  planHint: z.string().default('To plan a branch, open the menu of its row in the screen map and pick Plan this area.'),
  stage: z.string().default('Stage'),
  notPlanned: z.string().default('Not planned'),
  changePlan: z.string().default('Change'),
  planFocused: z.string().default('Plan…'),
  addBelow: z.string().default('Add step below'),
  addAfter: z.string().default('Add step after'),
  addTransition: z.string().default('Add transition to…'),
  addPath: z.string().default('Add a new path'),
  deleteStep: z.string().default('Delete step'),
  temporary: z.string().default('Temporary'),
  temporaryUntil: z.string().default('Temporary, until {stage}'),
  temporaryLegend: z.string().default('Removed or replaced in a later stage'),
});

const PositionSchema = z.object({ x: z.number(), y: z.number(), z: z.number().positive() });

const CompactLayoutSchema = z.object({
  stepX: z.number().default(310),
  stepY: z.number().default(118),
  nodeWidth: z.number().default(160),
  nodeHeight: z.number().default(66),
  pad: z.number().default(34),
  headingSpace: z.number().default(20),
  headingLift: z.number().default(30),
  thumbHeight: z.number().default(112),
  thumbGap: z.number().default(8),
  attachGap: z.number().default(4),
  bus: z.number().default(26),
  cornerRadius: z.number().default(9),
  labelCharWidth: z.number().default(5.9),
  labelPadding: z.number().default(12),
});

const FullLayoutSchema = z.object({
  cardWidth: z.number().default(270),
  gapX: z.number().default(150),
  gapY: z.number().default(22),
  rootGap: z.number().default(110),
  headingHeight: z.number().default(40),
  anchorY: z.number().default(22),
  bus: z.number().default(26),
  cornerRadius: z.number().default(9),
  labelOffsetX: z.number().default(12),
  labelOffsetY: z.number().default(7),
});

const IndexSchema = z.object({
  label: TemplateSourceSchema.optional(),
  indent: z.number().default(12),
  indentStep: z.number().default(10),
  maxDepth: z.number().int().default(5),
});

const ViewportSchema = z.object({
  indexPad: z.number().default(276),
  panelPad: z.number().default(396),
  edgePad: z.number().default(40),
  jumpOffset: z.number().default(20),
  jumpShiftX: z.number().default(80),
  jumpScreenY: z.number().default(220),
  jumpMinZoom: z.number().default(0.8),
});

const ModeSchema = z.enum(['auto', 'compact', 'full']);

const DefaultsSchema = z.object({
  cardMode: ModeSchema.default('auto'),
  showThumbs: z.boolean().default(true),
  indexOpen: z.boolean().default(true),
  joinPaths: z.boolean().optional(),
});

const TreeViewObjectSchema = z.object({
  kind: FieldPathSchema.optional(),
  kinds: z.array(NodeKindSchema).min(1).optional(),
  children: FieldPathSchema.optional(),
  parent: z.union([FieldPathSchema, z.array(FieldPathSchema).min(1)]).optional(),
  title: TemplateSourceSchema,
  text: TemplateSourceSchema.optional(),
  caption: TemplateSourceSchema.optional(),
  edgeLabel: TemplateSourceSchema.optional(),
  heading: TemplateSourceSchema.optional(),
  variant: VariantSchema.optional(),
  anchors: AnchorsSchema.optional(),
  scope: ScopeSchema.optional(),
  group: GroupSchema.optional(),
  screen: ScreenSchema.optional(),
  notes: NotesSchema.optional(),
  chips: z.array(ChipSectionSchema).default([]),
  effects: EffectsSchema.optional(),
  touches: z.array(TouchSchema).default([]),
  labels: LabelsSchema.prefault({}),
  home: PositionSchema.default({ x: 276, y: 70, z: 1 }),
  compact: CompactLayoutSchema.prefault({}),
  full: FullLayoutSchema.prefault({}),
  index: IndexSchema.prefault({}),
  viewport: ViewportSchema.prefault({}),
  defaults: DefaultsSchema.prefault({}),
});

type TreeViewObject = z.infer<typeof TreeViewObjectSchema>;

const checkSources = (config: TreeViewObject, context: z.RefinementCtx) => {
  if (!config.kind === !config.kinds) context.addIssue({ code: 'custom', path: ['kind'], message: 'give exactly one of: kind, kinds' });
  if (!config.children === !config.parent) context.addIssue({ code: 'custom', path: ['children'], message: 'give exactly one of: children, parent' });
};

const normalizeKinds = ({ kind, kinds, ...rest }: TreeViewObject) => {
  const nodeKinds: TreeNodeKind[] = kinds ?? (kind ? [{ kind }] : []);
  return { ...rest, kinds: nodeKinds };
};

export const TreeViewConfigSchema = TreeViewObjectSchema.superRefine(checkSources).transform(normalizeKinds);

export type TreeViewConfig = z.infer<typeof TreeViewConfigSchema>;

export type TreeCardMode = z.infer<typeof ModeSchema>;

export type TreeChipSection = z.infer<typeof ChipSectionSchema>;

export type TreeChipLink = z.infer<typeof ChipLinkSchema>;

export type TreeCompactLayout = z.infer<typeof CompactLayoutSchema>;

export type TreeFullLayout = z.infer<typeof FullLayoutSchema>;

export type TreeIndexConfig = z.infer<typeof IndexSchema>;

export const TREE_CARD_MODES: TreeCardMode[] = ['compact', 'full'];

export const TREE_FALLBACK_CARD_MODE: TreeCardMode = 'compact';

export const defaultJoinPaths = (config: TreeViewConfig): boolean => config.defaults.joinPaths ?? config.anchors?.draw === 'link';

export const isTreeCardMode =(value: unknown): value is TreeCardMode => ModeSchema.safeParse(value).success;

export type ParsedTreeConfig = { config: TreeViewConfig; error: null } | { config: null; error: string };

export const parseTreeViewConfig = (view: ViewDef): ParsedTreeConfig => {
  const { id: _id, name: _name, type: _type, ...rest } = view;
  const parsed = TreeViewConfigSchema.safeParse(rest);
  if (parsed.success) return { config: parsed.data, error: null };
  return { config: null, error: describeIssues(parsed.error.issues) };
};
