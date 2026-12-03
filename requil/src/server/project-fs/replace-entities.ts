import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Finding, ImportedEntity, KindDef } from '@core/model';
import { ENTITIES_DIR, ENTITY_EXTENSION, ENTITY_ID_RULE, entityFilePath, isEntityId, ORDER_FILE } from '@core/bundle';
import { parseEntityFile, serializeEntityFile } from '@core/format';
import { writeOrder } from './order-file';

export type ReplaceEntitiesParams = {
  dir: string;
  kinds: Record<string, KindDef>;
  kindIds: string[];
  entities: ImportedEntity[];
  orders: Record<string, string[]>;
};

const readExistingNotes = (dir: string, kind: KindDef) => {
  const notes = new Map<string, string>();
  const folder = join(dir, ENTITIES_DIR, kind.id);
  if (!existsSync(folder)) return notes;
  for (const name of readdirSync(folder)) {
    if (!name.endsWith(ENTITY_EXTENSION)) continue;
    const parsed = parseEntityFile(readFileSync(join(folder, name), 'utf8'), kind);
    if (parsed.notes) notes.set(name.slice(0, -ENTITY_EXTENSION.length), parsed.notes);
  }
  return notes;
};

const clearKindFolder = (folder: string) => {
  if (!existsSync(folder)) return;
  for (const name of readdirSync(folder)) if (name.endsWith(ENTITY_EXTENSION) || name === ORDER_FILE) unlinkSync(join(folder, name));
};

export type ReplaceEntitiesResult = { written: Record<string, number>; findings: Finding[] };

const invalidId = (kind: string, id: string): Finding => ({
  level: 'error',
  code: 'id-invalid',
  message: `„${id}” nie jest poprawnym id (${ENTITY_ID_RULE}).`,
  kind,
  id,
});

const idFindings = ({ kindIds, entities, orders }: ReplaceEntitiesParams): Finding[] => [
  ...kindIds.filter((kind) => !isEntityId(kind)).map((kind) => invalidId(kind, kind)),
  ...entities.filter((entity) => kindIds.includes(entity.kind) && !isEntityId(entity.id)).map((entity) => invalidId(entity.kind, entity.id)),
  ...kindIds.flatMap((kind) => (orders[kind] ?? []).filter((id) => !isEntityId(id)).map((id) => invalidId(kind, id))),
];

export const replaceEntities = (params: ReplaceEntitiesParams): ReplaceEntitiesResult => {
  const { dir, kinds, kindIds, entities, orders } = params;
  const unknownKind = kindIds.find((kindId) => !kinds[kindId]);
  if (unknownKind != null) throw new Error(`Nieznany rodzaj „${unknownKind}”.`);
  const findings = idFindings(params);
  if (findings.length) return { written: {}, findings };
  const written: Record<string, number> = {};
  for (const kindId of kindIds) {
    const kind = kinds[kindId];
    if (!kind) continue;
    const notes = readExistingNotes(dir, kind);
    const folder = join(dir, ENTITIES_DIR, kindId);
    clearKindFolder(folder);
    mkdirSync(folder, { recursive: true });
    const own = entities.filter((entity) => entity.kind === kindId);
    for (const entity of own) {
      writeFileSync(join(dir, entityFilePath(kindId, entity.id)), serializeEntityFile(entity.data, kind, notes.get(entity.id)), 'utf8');
    }
    writeOrder(dir, kindId, orders[kindId] ?? own.map((entity) => entity.id));
    written[kindId] = own.length;
  }
  return { written, findings };
};
