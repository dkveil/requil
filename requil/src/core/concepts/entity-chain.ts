import { childIds, parentRefFields, readText, refKinds } from '@core/data';
import type { Bundle, Entity } from '@core/model';

export type EntityParents = ReadonlyMap<string, Entity>;

export const entityKey = (kind: string, id: string) => `${kind}/${id}`;

export const entityParents = (bundle: Bundle): EntityParents => {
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

export const entityChain = (parents: EntityParents, entity: Entity): Entity[] => {
  const chain: Entity[] = [entity];
  const seen = new Set([entityKey(entity.kind, entity.id)]);
  for (let parent = parents.get(entityKey(entity.kind, entity.id)); parent && !seen.has(entityKey(parent.kind, parent.id)); parent = parents.get(entityKey(parent.kind, parent.id))) {
    seen.add(entityKey(parent.kind, parent.id));
    chain.push(parent);
  }
  return chain;
};
