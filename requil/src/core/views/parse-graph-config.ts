import type { ViewDef } from '@core/model';
import { describeIssues } from './describe-issues';
import { GraphViewConfigSchema, type GraphViewConfig } from './graph-view.schema';

export type ParsedGraphConfig = { config: GraphViewConfig; error: null } | { config: null; error: string };

const parsedViews = new WeakMap<ViewDef, ParsedGraphConfig>();

export const parseGraphConfig = (view: ViewDef): ParsedGraphConfig => {
  const cached = parsedViews.get(view);
  if (cached) return cached;
  const parsed = GraphViewConfigSchema.safeParse(view);
  const result: ParsedGraphConfig = parsed.success
    ? { config: parsed.data, error: null }
    : { config: null, error: describeIssues(parsed.error.issues) };
  parsedViews.set(view, result);
  return result;
};
