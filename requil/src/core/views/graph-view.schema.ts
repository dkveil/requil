import { z } from '@shared/lib/zod-setup';
import { GRID_SIZE } from '@shared/constants/grid';
import { TemplateSourceSchema } from '@core/template';

const ColumnSchema = z.object({
  tag: z.enum(['b', 'span']).default('span'),
  text: TemplateSourceSchema,
});

const BadgeSchema = z.object({ field: z.string(), text: z.string() });

const ValuesSchema = z.object({ field: z.string(), separator: z.string().default(', ') });

const RowsSchema = z.object({
  list: z.string(),
  key: z.string(),
  keyAttribute: z.string().default('key'),
  columns: z.array(ColumnSchema).default([]),
  badges: z.array(BadgeSchema).default([]),
  values: ValuesSchema.optional(),
});

const BackrefsSchema = z.object({
  kind: z.string(),
  field: z.string(),
  attribute: z.string(),
  className: z.string().optional(),
  text: TemplateSourceSchema,
});

const FooterSchema = z.object({
  lines: z.string().optional(),
  backrefs: BackrefsSchema.optional(),
  notes: z.string().optional(),
});

const RecordCardSchema = z.object({
  type: z.literal('record'),
  title: TemplateSourceSchema,
  subtitle: TemplateSourceSchema.optional(),
  rows: RowsSchema,
  footer: FooterSchema.optional(),
});

const ListCardSchema = z.object({
  type: z.enum(['list', 'note']),
  title: TemplateSourceSchema,
  subtitle: TemplateSourceSchema.optional(),
  items: z.string(),
  itemText: TemplateSourceSchema.optional(),
});

const PluginCardSchema = z.object({
  type: z.literal('plugin'),
  renderer: z.string(),
  options: z.record(z.string(), z.unknown()).optional(),
});

const HTML_FILE_PATTERN = /\.html$/;

const HtmlCardSchema = z.object({
  type: z.literal('html'),
  template: z.string().regex(HTML_FILE_PATTERN, 'a card template is an .html file of the project'),
  width: z.number().positive().optional(),
  html: z.string().optional(),
});

const CardSchema = z.discriminatedUnion('type', [RecordCardSchema, ListCardSchema, PluginCardSchema, HtmlCardSchema]);

const ColorSchema = z.object({
  kind: z.string(),
  match: z.string(),
  value: z.string(),
  default: z.string().optional(),
  cssVar: z.string().default('--app'),
});

const NodeSchema = z.object({
  kind: z.string(),
  domPrefix: z.string().default(''),
  className: z.string().optional(),
  position: z.object({ x: z.string().default('x'), y: z.string().default('y') }).prefault({}),
  layout: z.enum(['tree', 'satellite']).default('tree'),
  color: ColorSchema.optional(),
  label: z.string().optional(),
  accent: z.string().optional(),
  meta: TemplateSourceSchema.optional(),
  card: CardSchema,
});

const EdgeSchema = z.object({
  kind: z.string(),
  list: z.string(),
  source: z.string().optional(),
  sourceKind: z.string().optional(),
  sourceRow: z.string().optional(),
  target: z.string().optional(),
  targetKind: z.string().optional(),
  className: z.string().optional(),
  layout: z.boolean().default(false),
});

const HomeSchema = z.object({ x: z.number(), y: z.number(), z: z.number().positive() });

const CardGeometrySchema = z
  .object({
    width: z.number().positive().default(280),
    anchorY: z.number().default(18),
    grid: z.number().positive().default(GRID_SIZE),
  })
  .prefault({});

const EdgeGeometrySchema = z
  .object({
    sameColumnBend: z.number().default(70),
    minBend: z.number().default(40),
    dotRadius: z.number().positive().default(3),
  })
  .prefault({});

const AutoLayoutSchema = z.object({
  mode: z.enum(['tree', 'kinds']).default('tree'),
  label: z.string().default('Arrange'),
  title: z.string().default('Arrange nodes in columns by their links'),
  left: z.number().default(60),
  top: z.number().default(100),
  columnWidth: z.number().positive().default(360),
  gap: z.number().default(40),
});

const FocusSchema = z
  .object({
    zoom: z.number().positive().default(1),
    screenY: z.number().default(140),
  })
  .prefault({});

const BoardLabelsSchema = z.object({
  empty: z.string().default('This board is empty'),
  emptyHint: z.string().default('Add a card by hand, or let an agent fill the board for you.'),
  addCard: z.string().default('Add a card'),
  copyPrompt: z.string().default('Copy a prompt for an agent'),
  copied: z.string().default('Copied'),
  pickKind: z.string().default('New card'),
});

export const GraphViewConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  home: HomeSchema.default({ x: 20, y: 20, z: 1 }),
  card: CardGeometrySchema,
  edge: EdgeGeometrySchema,
  autoLayout: AutoLayoutSchema.optional(),
  focus: FocusSchema,
  nodes: z.array(NodeSchema).min(1),
  edges: z.array(EdgeSchema).default([]),
  onCardClick: z.enum(['details']).optional(),
  refEdges: z.boolean().default(false),
  editable: z.boolean().default(true),
  labels: BoardLabelsSchema.prefault({}),
});

export type GraphViewConfig = z.infer<typeof GraphViewConfigSchema>;
export type GraphNodeConfig = z.infer<typeof NodeSchema>;
export type GraphEdgeConfig = z.infer<typeof EdgeSchema>;
export type BoardLabels = z.infer<typeof BoardLabelsSchema>;
export type GraphCardConfig = z.infer<typeof CardSchema>;
export type RecordCardConfig = z.infer<typeof RecordCardSchema>;
export type ListCardConfig = z.infer<typeof ListCardSchema>;
export type PluginCardConfig = z.infer<typeof PluginCardSchema>;
export type HtmlCardConfig = z.infer<typeof HtmlCardSchema>;
export type RowsConfig = z.infer<typeof RowsSchema>;
export type FooterConfig = z.infer<typeof FooterSchema>;
export type ColorConfig = z.infer<typeof ColorSchema>;
export type AutoLayoutConfig = z.infer<typeof AutoLayoutSchema>;
export type CardGeometry = z.infer<typeof CardGeometrySchema>;
export type EdgeGeometry = z.infer<typeof EdgeGeometrySchema>;
