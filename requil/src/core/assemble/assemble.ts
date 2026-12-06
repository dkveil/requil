import type { Bundle, Entity, FieldDef } from '@core/model';
import { readExportDef, type ExportRoot } from './export-def.schema';
import { childIdsOfKind, mapFields } from './walk-fields';

type AssembleContext = { bundle: Bundle; index: Map<string, Map<string, Entity>>; stack: Set<string> };

const buildIndex = (bundle: Bundle) =>
  new Map(Object.entries(bundle.entities).map(([kind, list]) => [kind, new Map(list.map((entity) => [entity.id, entity]))]));

const PLAN_ONLY_KEYS = new Set(['plannedBy', 'temporary']);

const exportedData = (data: Record<string, unknown>, fields: Record<string, FieldDef>) =>
  Object.fromEntries(Object.entries(data).filter(([key]) => fields[key]?.export !== false && (key in fields || !PLAN_ONLY_KEYS.has(key))));

const expandEntity = (context: AssembleContext, entity: Entity): Record<string, unknown> => {
  const key = `${entity.kind}:${entity.id}`;
  if (context.stack.has(key)) throw new Error(`Cycle in children fields: ${[...context.stack, key].join(' -> ')}`);
  context.stack.add(key);
  const fields = context.bundle.kinds[entity.kind]?.fields ?? {};
  const result = mapFields(context.bundle.kinds, exportedData(entity.data, fields), fields, (kind, item) => {
    if (typeof item !== 'string') return item;
    const child = context.index.get(kind)?.get(item);
    return child ? expandEntity(context, child) : item;
  });
  context.stack.delete(key);
  return result;
};

const rootEntities = (bundle: Bundle, kind: string) => {
  const childIds = new Set<string>();
  for (const [ownerKind, list] of Object.entries(bundle.entities)) {
    const fields = bundle.kinds[ownerKind]?.fields ?? {};
    for (const entity of list) for (const id of childIdsOfKind(bundle.kinds, entity.data, fields, kind)) childIds.add(id);
  }
  return (bundle.entities[kind] ?? []).filter((entity) => !childIds.has(entity.id));
};

const withoutIdField = (bundle: Bundle, kind: string, data: Record<string, unknown>) => {
  const idField = bundle.kinds[kind]?.idField;
  if (!idField) return data;
  const { [idField]: _omitted, ...rest } = data;
  return rest;
};

const assembleRoot = (context: AssembleContext, root: ExportRoot): unknown => {
  const { bundle } = context;
  const list = root.roots ? rootEntities(bundle, root.kind) : (bundle.entities[root.kind] ?? []);
  if (root.as === 'map') {
    return Object.fromEntries(list.map((entity) => [entity.id, withoutIdField(bundle, root.kind, expandEntity(context, entity))]));
  }
  if (root.as === 'single') {
    const entity = root.id ? list.find((item) => item.id === root.id) : list[0];
    if (!entity) throw new Error(`No entity ${root.kind}${root.id ? `:${root.id}` : ''} for key “${root.key}”.`);
    return expandEntity(context, entity);
  }
  return list.map((entity) => expandEntity(context, entity));
};

export const assemble = (bundle: Bundle, exportName: string): unknown => {
  const def = readExportDef(bundle, exportName);
  const context: AssembleContext = { bundle, index: buildIndex(bundle), stack: new Set() };
  return Object.fromEntries(def.root.map((root) => [root.key, assembleRoot(context, root)]));
};

export const stringifyExport = (bundle: Bundle, exportName: string) => {
  const def = readExportDef(bundle, exportName);
  return JSON.stringify(assemble(bundle, exportName), null, def.indent);
};
