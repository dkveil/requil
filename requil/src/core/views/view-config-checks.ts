import type { Bundle, ViewDef } from '@core/model';

import { describeIssues } from './describe-issues';
import { DocViewConfigSchema } from './doc-view.schema';
import { checkKanbanView } from './kanban-view.schema';
import { checkLinksView } from './links-view.schema';
import { checkStagesView, STAGES_VIEW_TYPE } from './stages-view.schema';
import { parseListViewConfig } from './list-view.schema';
import { parseGraphConfig } from './parse-graph-config';

export type ViewConfigCheck = (view: ViewDef, bundle?: Bundle) => string | null;

const checkDocView: ViewConfigCheck = (view) => {
  const parsed = DocViewConfigSchema.safeParse(view);
  return parsed.success ? null : describeIssues(parsed.error.issues);
};

const viewConfigChecks = new Map<string, ViewConfigCheck>([
  ['graph', (view) => parseGraphConfig(view).error],
  ['list', (view) => parseListViewConfig(view).error],
  ['doc', checkDocView],
  ['html', () => null],
  ['kanban', checkKanbanView],
  ['links', checkLinksView],
  [STAGES_VIEW_TYPE, checkStagesView],
]);

export const registerViewConfigCheck = (type: string, check: ViewConfigCheck) => {
  viewConfigChecks.set(type, check);
};

export const getViewConfigCheck = (type: string): ViewConfigCheck | null => viewConfigChecks.get(type) ?? null;
