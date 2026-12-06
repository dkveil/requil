import type { Bundle, Entity } from '@core/model';
import { refKinds } from './field-defs';
import { childIds, parentRefFields } from './hierarchy';
import { readPath } from './path';

export type ChildLink = { type: 'children'; field: string } | { type: 'parent-ref'; field: string };

export type EntityParent = { entity: Entity; link: ChildLink };

export const childLinkOf = (bundle: Bundle, parentKind: string, childKind: string): ChildLink | null => {
  const children = Object.entries(bundle.kinds[parentKind]?.fields ?? {}).find(([, def]) => def.type === 'children' && def.kind === childKind);
  if (children) return { type: 'children', field: children[0] };
  const parentRef = parentRefFields(bundle, childKind).find(([, def]) => refKinds(def).includes(parentKind));
  return parentRef ? { type: 'parent-ref', field: parentRef[0] } : null;
};

export const parentOfEntity = (bundle: Bundle, kind: string, id: string): EntityParent | null => {
  for (const [parentKind, entities] of Object.entries(bundle.entities)) {
    const link = childLinkOf(bundle, parentKind, kind);
    if (link?.type !== 'children') continue;
    const entity = entities.find((candidate) => childIds(candidate, link.field).includes(id));
    if (entity) return { entity, link };
  }
  const child = (bundle.entities[kind] ?? []).find((candidate) => candidate.id === id);
  for (const [field, def] of parentRefFields(bundle, kind)) {
    const parentId = child ? readPath(child.data, field) : null;
    if (typeof parentId !== 'string' || !parentId) continue;
    for (const parentKind of refKinds(def)) {
      const entity = (bundle.entities[parentKind] ?? []).find((candidate) => candidate.id === parentId);
      if (entity) return { entity, link: { type: 'parent-ref', field } };
    }
  }
  return null;
};

export type ChildListHolder = { kind: string; id: string; field: string; ids: string[] };

export const childListHolders = (bundle: Bundle, kind: string, id: string): ChildListHolder[] =>
  Object.entries(bundle.entities).flatMap(([holderKind, entities]) => {
    const fields = Object.entries(bundle.kinds[holderKind]?.fields ?? {}).filter(([, def]) => def.type === 'children' && def.kind === kind);
    return fields.flatMap(([field]) =>
      entities.flatMap((entity): ChildListHolder[] => {
        const ids = childIds(entity, field);
        return ids.includes(id) ? [{ kind: holderKind, id: entity.id, field, ids: ids.filter((child) => child !== id) }] : [];
      }),
    );
  });
