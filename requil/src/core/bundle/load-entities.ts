import type { Entity, Finding, KindDef, ProjectFiles } from '@core/model';
import { parseEntityFile } from '@core/format';
import { OrderSchema } from '@core/schema';
import { ENTITIES_DIR, ENTITY_EXTENSION, ENTITY_ID_RULE, isEntityId, ORDER_FILE, orderFilePath } from './bundle-paths';
import { readYaml, zodFindings } from './read-yaml';

export type LoadedEntities = { entities: Record<string, Entity[]>; orders: Record<string, string[]>; findings: Finding[] };

type EntityFileRef = { kind: string; id: string; file: string };

const entityFileRefs = (paths: string[]): EntityFileRef[] =>
  paths.flatMap((file) => {
    const parts = file.split('/');
    if (parts.length !== 3 || parts[0] !== ENTITIES_DIR) return [];
    const [, kind, name] = parts;
    if (!kind || !name || !name.endsWith(ENTITY_EXTENSION)) return [];
    return [{ kind, id: name.slice(0, -ENTITY_EXTENSION.length), file }];
  });

const readOrder = (files: ProjectFiles, kind: string, findings: Finding[]) => {
  const file = orderFilePath(kind);
  const text = files[file];
  if (text == null) return [];
  const read = readYaml(text, file);
  findings.push(...read.findings);
  if (read.value == null) return [];
  const parsed = OrderSchema.safeParse(read.value);
  if (parsed.success) return parsed.data;
  findings.push(...zodFindings(file, parsed.error.issues, 'order-invalid'));
  return [];
};

const sortByOrder = (list: Entity[], order: string[]) => {
  const position = new Map(order.map((id, index) => [id, index]));
  return [...list].sort((left, right) => {
    const leftPosition = position.get(left.id) ?? Number.POSITIVE_INFINITY;
    const rightPosition = position.get(right.id) ?? Number.POSITIVE_INFINITY;
    if (leftPosition !== rightPosition) return leftPosition - rightPosition;
    return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
  });
};

const checkOrder = (kind: string, order: string[], list: Entity[]): Finding[] => {
  const file = orderFilePath(kind);
  const ids = new Set(list.map((entity) => entity.id));
  const listed = new Set<string>();
  const findings: Finding[] = [];
  for (const id of order) {
    if (listed.has(id)) findings.push({ level: 'warning', code: 'order-duplicate', message: `“${id}” appears in _order.yaml more than once.`, file, kind, id });
    if (!ids.has(id)) findings.push({ level: 'warning', code: 'order-unknown', message: `_order.yaml lists “${id}”, which does not exist.`, file, kind, id });
    listed.add(id);
  }
  if (!order.length && list.length <= 1) return findings;
  for (const entity of list) {
    if (!listed.has(entity.id)) findings.push({ level: 'warning', code: 'order-missing', message: `Entity “${entity.id}” is not in _order.yaml, it goes to the end.`, file: entity.file, kind, id: entity.id });
  }
  return findings;
};

const kindDirectories = (paths: string[]) =>
  new Set(paths.flatMap((file) => {
    const parts = file.split('/');
    return parts.length === 3 && parts[0] === ENTITIES_DIR && parts[2] === ORDER_FILE && parts[1] ? [parts[1]] : [];
  }));

export const loadEntities = (files: ProjectFiles, kinds: Record<string, KindDef>): LoadedEntities => {
  const findings: Finding[] = [];
  const grouped: Record<string, Entity[]> = {};
  const unknownKinds = new Set<string>();
  for (const ref of entityFileRefs(Object.keys(files).sort())) {
    const kind = kinds[ref.kind];
    if (!kind) {
      if (!unknownKinds.has(ref.kind)) {
        unknownKinds.add(ref.kind);
        findings.push({ level: 'error', code: 'kind-unknown', message: `Entity directory of kind “${ref.kind}”, which is not in kinds/.`, file: `${ENTITIES_DIR}/${ref.kind}/`, kind: ref.kind });
      }
      continue;
    }
    if (!isEntityId(ref.id)) {
      findings.push({ level: 'error', code: 'id-invalid', message: `File name “${ref.id}” is not a valid id (${ENTITY_ID_RULE}).`, file: ref.file, kind: ref.kind, id: ref.id });
    }
    const parsed = parseEntityFile(files[ref.file] ?? '', kind);
    findings.push(...parsed.findings.map((finding) => ({ ...finding, file: ref.file, kind: ref.kind, id: ref.id })));
    const entity: Entity = { id: ref.id, kind: ref.kind, data: parsed.data, file: ref.file };
    if (parsed.notes) entity.notes = parsed.notes;
    (grouped[ref.kind] ??= []).push(entity);
  }
  const entities: Record<string, Entity[]> = {};
  const orders: Record<string, string[]> = {};
  const kindIds = new Set([...Object.keys(kinds), ...kindDirectories(Object.keys(files))]);
  for (const kind of kindIds) {
    const order = readOrder(files, kind, findings);
    orders[kind] = order;
    if (!kinds[kind]) continue;
    entities[kind] = sortByOrder(grouped[kind] ?? [], order);
    findings.push(...checkOrder(kind, order, entities[kind]));
  }
  return { entities, orders, findings };
};
