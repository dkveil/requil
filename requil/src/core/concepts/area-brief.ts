import { childIds, parentRefFields, readPath, readText, refKinds, titleFieldOf } from '@core/data';
import { formatAddress } from '@core/index/address';
import type { Bundle, ConceptDef, ConceptStage, Entity } from '@core/model';
import { stageAddress } from './concept-stages';
import { createPlanResolver, type NodePlan } from './node-plan';
import { createTemporaryResolver, ownTemporary } from './temporary';

const entityKey = (kind: string, id: string) => `${kind}/${id}`;

const code = (text: string) => `\`${text}\``;

const parentMap = (bundle: Bundle) => {
  const parents = new Map<string, Entity>();
  for (const [kind, entities] of Object.entries(bundle.entities)) {
    const fields = Object.entries(bundle.kinds[kind]?.fields ?? {});
    for (const entity of entities) {
      for (const [field, def] of fields) {
        if (def.type !== 'children') continue;
        for (const id of childIds(entity, field)) if (!parents.has(entityKey(def.kind, id))) parents.set(entityKey(def.kind, id), entity);
      }
    }
  }
  for (const [kind, entities] of Object.entries(bundle.entities)) {
    const refs = parentRefFields(bundle, kind);
    for (const entity of entities) {
      if (parents.has(entityKey(kind, entity.id))) continue;
      for (const [field, def] of refs) {
        const parentId = readText(entity.data, field);
        const parent = refKinds(def).flatMap((parentKind) => (bundle.entities[parentKind] ?? []).filter((candidate) => candidate.id === parentId))[0];
        if (parent) parents.set(entityKey(kind, entity.id), parent);
      }
    }
  }
  return parents;
};

const chainOf = (parents: Map<string, Entity>, entity: Entity) => {
  const chain: unknown[] = [entity.data];
  const seen = new Set([entityKey(entity.kind, entity.id)]);
  for (let parent = parents.get(entityKey(entity.kind, entity.id)); parent && !seen.has(entityKey(parent.kind, parent.id)); parent = parents.get(entityKey(parent.kind, parent.id))) {
    seen.add(entityKey(parent.kind, parent.id));
    chain.push(parent.data);
  }
  return chain;
};

const titleOf = (bundle: Bundle, entity: Entity) => {
  const kind = bundle.kinds[entity.kind];
  const field = kind ? titleFieldOf(kind) : null;
  const title = field ? readPath(entity.data, field) : null;
  return typeof title === 'string' && title.trim() ? title.trim() : entity.id;
};

const isIn = (plan: NodePlan | null, concept: ConceptDef, stage: ConceptStage | null) => !!plan && plan.conceptId === concept.id && (!stage || plan.stageId === stage.id);

export const areaBriefBlocks = (bundle: Bundle, concept: ConceptDef, stage: ConceptStage | null): string[] => {
  const parents = parentMap(bundle);
  const resolvePlan = createPlanResolver(bundle);
  const resolveTemporary = createTemporaryResolver(bundle);
  const entities = Object.values(bundle.entities).flat();
  const line = (entity: Entity, text: string) => `- ${titleOf(bundle, entity)} (${code(formatAddress(entity.kind, entity.id))})${text}`;
  const planned = entities.filter((entity) => {
    const own = resolvePlan([entity.data]);
    return own?.source === 'plannedBy' && isIn(own, concept, stage);
  });
  const temporaries = entities.filter((entity) => ownTemporary(entity.data) != null);
  const starting = temporaries.flatMap((entity) => {
    if (!isIn(resolvePlan(chainOf(parents, entity)), concept, stage)) return [];
    const end = resolveTemporary([entity.data])?.end;
    return [line(entity, `: build as a stop gap, ${end ? `removed in ${end.stageName} (${code(stageAddress(end.conceptId, end.stageId))})` : 'its end is not decided yet'}`)];
  });
  const ending = stage ? temporaries.filter((entity) => ownTemporary(entity.data) === stageAddress(concept.id, stage.id)).map((entity) => line(entity, ': remove in this stage')) : [];
  const temporaryLines = [...starting, ...ending];
  return [
    ...(planned.length ? [`## Planned areas (${planned.length})`, planned.map((entity) => line(entity, ' and the steps under it')).join('\n')] : []),
    ...(temporaryLines.length ? [`## Temporary areas (${temporaryLines.length})`, temporaryLines.join('\n')] : []),
  ];
};
