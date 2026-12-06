import { countPlans, createPlanResolver, entityChain, entityKey, entityParents, isBuiltNode, type NodePlan, type PlanConceptCount, type PlanSource } from '@core/concepts';
import type { Bundle, Entity } from '@core/model';
import { parseTreeViewConfig } from './tree-view.schema';

export type ProjectPlanNode = { entity: Entity; plan: NodePlan | null; isBuilt: boolean; area: Entity | null };

export type StageArea = { entity: Entity; source: PlanSource; steps: number; built: number };

const TREE_VIEW_TYPE = 'tree';

export type TreeViewKinds = { viewId: string; kinds: string[] };

export const treeViewsOf = (bundle: Bundle): TreeViewKinds[] =>
  bundle.views.filter((view) => view.type === TREE_VIEW_TYPE).map((view) => ({ viewId: view.id, kinds: parseTreeViewConfig(view).config?.kinds.map((entry) => entry.kind) ?? [] }));

export const treeViewKinds = (bundle: Bundle): string[] => [...new Set(treeViewsOf(bundle).flatMap((view) => view.kinds))];

export const projectPlanNodes = (bundle: Bundle): ProjectPlanNode[] => {
  const parents = entityParents(bundle);
  const resolve = createPlanResolver(bundle);
  return treeViewKinds(bundle).flatMap((kind) =>
    (bundle.entities[kind] ?? []).map((entity): ProjectPlanNode => {
      const chain = entityChain(parents, entity);
      const position = chain.findIndex((item) => !!resolve([item.data]));
      const area = chain[position] ?? null;
      const own = area ? resolve([area.data]) : null;
      return { entity, plan: own ? { ...own, isStart: position === 0 } : null, isBuilt: isBuiltNode(entity.data), area };
    }),
  );
};

export const projectPlanCounts = (bundle: Bundle, nodes: ProjectPlanNode[] = projectPlanNodes(bundle)): PlanConceptCount[] => countPlans(bundle.concepts, nodes);

export const stageAreas = (nodes: ProjectPlanNode[], conceptId: string, stageId: string | null): StageArea[] => {
  const areas = new Map<string, StageArea>();
  for (const node of nodes) {
    if (!node.plan || !node.area || node.plan.conceptId !== conceptId || node.plan.stageId !== stageId) continue;
    const key = entityKey(node.area.kind, node.area.id);
    const area = areas.get(key) ?? { entity: node.area, source: node.plan.source, steps: 0, built: 0 };
    areas.set(key, { ...area, steps: area.steps + 1, built: area.built + (node.isBuilt ? 1 : 0) });
  }
  return [...areas.values()];
};
