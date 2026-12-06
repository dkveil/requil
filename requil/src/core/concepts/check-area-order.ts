import { conceptFilePath } from '@core/bundle/bundle-paths';
import { childIds, childrenField, readText } from '@core/data';
import type { Bundle, Entity, Finding } from '@core/model';
import { conceptStages } from './concept-stages';
import { createPlanResolver, PLANNED_BY_KEY, type PlanSource } from './node-plan';

type AreaStart = { entity: Entity; feature: string; conceptId: string; stageIndex: number; source: PlanSource };

export const AREA_ORDER_CODE = 'concept-stage-tree-order';

const parentsOf = (entities: Entity[], field: string) => {
  const parents = new Map<string, Entity>();
  for (const entity of entities) for (const id of childIds(entity, field)) if (!parents.has(id)) parents.set(id, entity);
  return parents;
};

export const checkAreaOrder = (bundle: Bundle): Finding[] => {
  if (!bundle.concepts.length) return [];
  const resolve = createPlanResolver(bundle);
  const startOf = (entity: Entity): AreaStart | null => {
    const plan = resolve([entity.data]);
    if (!plan) return null;
    const feature = plan.source === 'switch' ? (plan.feature ?? '') : readText(entity.data, PLANNED_BY_KEY);
    return { entity, feature, conceptId: plan.conceptId, stageIndex: plan.stageIndex, source: plan.source };
  };
  const findings: Finding[] = [];
  for (const kind of Object.keys(bundle.kinds)) {
    const field = childrenField(bundle, kind);
    if (!field) continue;
    const entities = bundle.entities[kind] ?? [];
    const parents = parentsOf(entities, field);
    const laterSwitchStart = (entity: Entity, child: AreaStart) => {
      const seen = new Set<string>([entity.id]);
      for (let parent = parents.get(entity.id); parent && !seen.has(parent.id); parent = parents.get(parent.id)) {
        seen.add(parent.id);
        const start = startOf(parent);
        const index = start && start.stageIndex >= 0 ? start.stageIndex : Number.POSITIVE_INFINITY;
        if (start?.source === 'switch' && start.conceptId === child.conceptId && child.stageIndex < index) return start;
      }
      return null;
    };
    for (const entity of entities) {
      const child = startOf(entity);
      const parent = child && child.stageIndex >= 0 ? laterSwitchStart(entity, child) : null;
      if (!child || !parent) continue;
      const concept = bundle.concepts.find((candidate) => candidate.id === child.conceptId);
      const stages = concept ? conceptStages(concept) : [];
      findings.push({
        level: 'warning',
        code: AREA_ORDER_CODE,
        message: `${kind}/${entity.id} (“${child.feature}”, stage “${stages[child.stageIndex]?.name}”) hangs under ${kind}/${parent.entity.id} (“${parent.feature}”, ${parent.stageIndex >= 0 ? `stage “${stages[parent.stageIndex]?.name}”` : 'in no stage'}) of concept “${child.conceptId}”; the switch of the parent hides it with the parent in the map after the earlier stage. Move it to the parent's stage or later, or plan the parent with plannedBy.`,
        file: conceptFilePath(child.conceptId),
        kind,
        id: entity.id,
      });
    }
  }
  return findings;
};
