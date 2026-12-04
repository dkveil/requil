import { conceptFilePath } from '@core/bundle/bundle-paths';
import { childIds, childrenField, readText } from '@core/data';
import type { Bundle, Entity, Finding } from '@core/model';
import { conceptStages, stageIndexByFeature } from './concept-stages';
import { conceptOwners } from './mask-switch-state';

type AreaStart = { entity: Entity; feature: string; conceptId: string; stageIndex: number };

export const AREA_ORDER_CODE = 'concept-stage-tree-order';

const parentsOf = (entities: Entity[], field: string) => {
  const parents = new Map<string, Entity>();
  for (const entity of entities) for (const id of childIds(entity, field)) if (!parents.has(id)) parents.set(id, entity);
  return parents;
};

export const checkAreaOrder = (bundle: Bundle): Finding[] => {
  const conditionField = bundle.conditions.when;
  if (!conditionField || !bundle.concepts.length) return [];
  const owners = conceptOwners(bundle.concepts);
  const stageIndexes = new Map(bundle.concepts.map((concept) => [concept.id, stageIndexByFeature(concept)]));
  const startOf = (entity: Entity): AreaStart | null => {
    const feature = readText(entity.data, conditionField);
    const owner = feature ? owners.get(feature) : null;
    if (!owner) return null;
    return { entity, feature, conceptId: owner.id, stageIndex: stageIndexes.get(owner.id)?.get(feature) ?? -1 };
  };
  const findings: Finding[] = [];
  for (const kind of Object.keys(bundle.kinds)) {
    const field = childrenField(bundle, kind);
    if (!field) continue;
    const entities = bundle.entities[kind] ?? [];
    const parents = parentsOf(entities, field);
    const nearestStart = (entity: Entity) => {
      const seen = new Set<string>([entity.id]);
      for (let parent = parents.get(entity.id); parent && !seen.has(parent.id); parent = parents.get(parent.id)) {
        seen.add(parent.id);
        const start = startOf(parent);
        if (start) return start;
      }
      return null;
    };
    for (const entity of entities) {
      const child = startOf(entity);
      const parent = child && child.stageIndex >= 0 ? nearestStart(entity) : null;
      const parentIndex = parent && parent.stageIndex >= 0 ? parent.stageIndex : Number.POSITIVE_INFINITY;
      if (!child || !parent || parent.conceptId !== child.conceptId || child.stageIndex >= parentIndex) continue;
      const concept = bundle.concepts.find((candidate) => candidate.id === child.conceptId);
      const stages = concept ? conceptStages(concept) : [];
      findings.push({
        level: 'warning',
        code: AREA_ORDER_CODE,
        message: `${kind}/${entity.id} (“${child.feature}”, stage “${stages[child.stageIndex]?.name}”) hangs under ${kind}/${parent.entity.id} (“${parent.feature}”, ${parent.stageIndex >= 0 ? `stage “${stages[parent.stageIndex]?.name}”` : 'in no stage'}) of concept “${child.conceptId}”; showing the map after the earlier stage hides it with its parent. Move it to the parent's stage or later.`,
        file: conceptFilePath(child.conceptId),
        kind,
        id: entity.id,
      });
    }
  }
  return findings;
};
