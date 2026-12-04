import { isVirtualKind } from '@core/data';
import type { Bundle, ViewDef } from '@core/model';
import { z } from '@shared/lib/zod-setup';
import { describeIssues } from './describe-issues';

export const LINK_RELATIONS = ['references', 'links', 'hierarchy', 'mentions'] as const;

export type LinkRelation = (typeof LINK_RELATIONS)[number];

export const DEFAULT_LINK_RELATIONS: LinkRelation[] = ['references', 'links', 'hierarchy'];

const LinksLabelsSchema = z.object({
  search: z.string().default('Search the graph'),
  legend: z.string().default('Kinds'),
  depth: z.string().default('Neighbours of the selection'),
  all: z.string().default('All'),
  unpinAll: z.string().default('Unpin all'),
  arranging: z.string().default('Arranging the graph…'),
  empty: z.string().default('Nothing to draw yet: this project has no entities of the chosen kinds.'),
  features: z.string().default('Features'),
  concepts: z.string().default('Concepts'),
  stages: z.string().default('Stages'),
});

export const LinksViewConfigSchema = z.object({
  kinds: z.array(z.string().min(1)).min(1).optional(),
  relations: z.array(z.enum(LINK_RELATIONS)).default(DEFAULT_LINK_RELATIONS),
  hideOrphans: z.boolean().default(false),
  labels: LinksLabelsSchema.prefault({}),
});

export type LinksViewConfig = z.infer<typeof LinksViewConfigSchema>;

export type LinksLabels = z.infer<typeof LinksLabelsSchema>;

export type ParsedLinksConfig = { config: LinksViewConfig; error: null } | { config: null; error: string };

const parsedViews = new WeakMap<ViewDef, ParsedLinksConfig>();

export const parseLinksViewConfig = (view: ViewDef): ParsedLinksConfig => {
  const cached = parsedViews.get(view);
  if (cached) return cached;
  const { id: _id, name: _name, type: _type, tabGroup: _tabGroup, ...rest } = view;
  const parsed = LinksViewConfigSchema.safeParse(rest);
  const result: ParsedLinksConfig = parsed.success ? { config: parsed.data, error: null } : { config: null, error: describeIssues(parsed.error.issues) };
  parsedViews.set(view, result);
  return result;
};

export const checkLinksView = (view: ViewDef, bundle?: Bundle): string | null => {
  const parsed = parseLinksViewConfig(view);
  if (parsed.error != null || !bundle) return parsed.error;
  const unknown = (parsed.config.kinds ?? []).filter((kind) => !bundle.kinds[kind] && !isVirtualKind(kind));
  return unknown.length ? `kinds: ${unknown.map((kind) => `“${kind}”`).join(', ')} is not a kind of the project (nor @feature, @concept, @stage).` : null;
};
