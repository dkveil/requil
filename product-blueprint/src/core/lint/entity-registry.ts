import type { Bundle, EntityData, FieldDef, KindDef } from '@core/model';
import { isRecord } from '@core/data';

export type RegisteredEntity = { data: EntityData; owner: string; embedded: boolean };

export type EntityRegistry = Map<string, Map<string, RegisteredEntity>>;

export type DuplicateEntity = { kind: string; id: string; owners: string[] };

const entityIdOf = (kind: KindDef | undefined, data: EntityData) => {
  if (!kind || kind.idField === false) return null;
  const value = data[kind.idField];
  return typeof value === 'string' || typeof value === 'number' ? String(value) : null;
};

const collectEmbeds = (value: unknown, def: FieldDef, visit: (kind: string, data: EntityData) => void) => {
  if (value == null) return;
  if (def.type === 'embed' && isRecord(value)) visit(def.kind, value);
  if (def.type === 'list' && Array.isArray(value)) for (const item of value) collectEmbeds(item, def.of, visit);
  if (def.type === 'map' && isRecord(value)) for (const item of Object.values(value)) collectEmbeds(item, def.of, visit);
  if (def.type === 'object' && isRecord(value)) collectFields(value, def.fields, visit);
};

const collectFields = (data: EntityData, fields: Record<string, FieldDef>, visit: (kind: string, data: EntityData) => void) => {
  for (const [key, def] of Object.entries(fields)) collectEmbeds(data[key], def, visit);
};

export const buildEntityRegistry = (bundle: Bundle) => {
  const registry: EntityRegistry = new Map();
  const duplicates: DuplicateEntity[] = [];
  const add = (kindId: string, id: string, entry: RegisteredEntity) => {
    const byId = registry.get(kindId) ?? new Map<string, RegisteredEntity>();
    registry.set(kindId, byId);
    const existing = byId.get(id);
    if (existing) {
      duplicates.push({ kind: kindId, id, owners: [existing.owner, entry.owner] });
      return;
    }
    byId.set(id, entry);
  };
  for (const [kindId, list] of Object.entries(bundle.entities)) {
    for (const entity of list) add(kindId, entity.id, { data: entity.data, owner: entity.file, embedded: false });
  }
  for (const [kindId, list] of Object.entries(bundle.entities)) {
    const kind = bundle.kinds[kindId];
    if (!kind) continue;
    for (const entity of list) {
      const visit = (embeddedKind: string, data: EntityData) => {
        const id = entityIdOf(bundle.kinds[embeddedKind], data);
        if (id != null) add(embeddedKind, id, { data, owner: entity.file, embedded: true });
        const nested = bundle.kinds[embeddedKind];
        if (nested) collectFields(data, nested.fields, visit);
      };
      collectFields(entity.data, kind.fields, visit);
    }
  }
  return { registry, duplicates };
};
