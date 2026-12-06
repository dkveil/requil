import type { ViewComponent } from '@core/model';
import { STAGES_VIEW_TYPE } from '@core/views';
import { DocView } from '@features/doc-view';
import { GraphView } from '@features/graph-view';
import { HTML_VIEW_TYPE, HtmlView } from '@features/html-view';
import { KANBAN_VIEW_TYPE, KanbanView } from '@features/kanban-view';
import { LINKS_VIEW_TYPE, LinksView } from '@features/links-view';
import { ListView } from '@features/list-view';
import { StagesView } from '@features/stages-view';
import { TreeView } from '@features/tree-view';
import { registerViewType } from './model/view-registry';

type BuiltInView = { type: string; component: ViewComponent };

export const BUILT_IN_VIEWS: BuiltInView[] = [
  { type: 'graph', component: GraphView },
  { type: 'doc', component: DocView },
  { type: 'list', component: ListView },
  { type: 'tree', component: TreeView },
  { type: KANBAN_VIEW_TYPE, component: KanbanView },
  { type: LINKS_VIEW_TYPE, component: LinksView },
  { type: STAGES_VIEW_TYPE, component: StagesView },
  { type: HTML_VIEW_TYPE, component: HtmlView },
];

export const registerBuiltInViews = () => {
  for (const { type, component } of BUILT_IN_VIEWS) registerViewType(type, component);
};
