import { embeddedId, isRecord, isSiblingItemRef, refKinds, siblingOwnerField, splitItemPath, type RefDef } from '@core/data';

import { formatAddress, formatItemAddress } from './address';
import { andConditions, objectCondition, type Condition } from './conditions';
import type { EdgeRelation, IndexEdge, IndexNode } from './index.types';
import { type NodeRegistry, resolveRefAddress, resolveTarget } from './node-registry';
import { type DataObjects, type FieldVisit, joinPath, type Siblings, walkObject } from './walk-data';

export type RawEdge = Omit<IndexEdge, 'condition'> & { node: IndexNode; local: Condition };

type Emit = (path: string, rel: EdgeRelation, to: string | null, objects: DataObjects) => void;

const ITEM_MARK = '#';

const itemTarget = (registry: NodeRegistry, def: RefDef, item: string, value: string, siblings: Siblings | null) => {
  const ownerField = siblings ? siblingOwnerField(def, siblings.fields) : null;
  const ownerId = ownerField && siblings ? siblings.data[ownerField] : null;
  const owner = typeof ownerId === 'string' ? resolveTarget(registry, refKinds(def), ownerId) : null;
  if (!owner) return null;
  return formatItemAddress(owner, `${splitItemPath(item).list}.${value}`);
};

const refRelation = (to: string | null): EdgeRelation => (to?.includes(ITEM_MARK) ? 'item' : 'ref');

const fieldEdges = (registry: NodeRegistry, emit: Emit, { value, def, path, siblings, objects }: FieldVisit) => {
  if (def.type === 'ref' && typeof value === 'string' && value) {
    const to = isSiblingItemRef(def) && def.item ? itemTarget(registry, def, def.item, value, siblings) : resolveRefAddress(registry, def, value);
    emit(path, refRelation(to), to, objects);
    return;
  }
  if (def.type === 'children' && Array.isArray(value)) {
    for (const child of value) if (typeof child === 'string') emit(path, 'child', resolveTarget(registry, [def.kind], child), objects);
    return;
  }
  if (def.type === 'map' && def.keys && isRecord(value)) {
    for (const key of Object.keys(value)) emit(joinPath(path, key), 'key', resolveTarget(registry, [def.keys.kind], key), objects);
    return;
  }
  if (def.type === 'embed' && isRecord(value)) {
    const id = embeddedId(registry.bundle, def.kind, value);
    if (id) emit(path, 'embed', formatAddress(def.kind, id), objects);
  }
};

const conditionEdges = (registry: NodeRegistry, emit: Emit, data: Record<string, unknown>, path: string, objects: DataObjects) => {
  const { switchKind, bundle } = registry;
  if (!switchKind) return;
  const pairs: [string, EdgeRelation][] = [
    [bundle.conditions.when, 'when'],
    [bundle.conditions.unless, 'unless'],
  ];
  for (const [key, rel] of pairs) {
    const value = data[key];
    if (typeof value === 'string' && value) emit(joinPath(path, key), rel, formatAddress(switchKind, value), objects);
  }
};

const elementCondition = (registry: NodeRegistry, objects: DataObjects): Condition =>
  andConditions(...objects.slice(1).map((data) => objectCondition(registry, data)));

export const nodeEdges = (registry: NodeRegistry, node: IndexNode): RawEdge[] => {
  const fields = registry.bundle.kinds[node.kind]?.fields;
  if (!fields) return [];
  const edges: RawEdge[] = [];
  const emit: Emit = (path, rel, to, objects) => {
    if (to) edges.push({ from: node.address, path, rel, to, node, local: elementCondition(registry, objects) });
  };
  walkObject(
    registry.bundle,
    { field: (visit) => fieldEdges(registry, emit, visit), object: (data, path, objects) => conditionEdges(registry, emit, data, path, objects) },
    node.data,
    fields,
  );
  return edges;
};
