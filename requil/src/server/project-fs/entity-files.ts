import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { EntityData, EntityPatch } from '@core/model';
import { ENTITY_ID_RULE, entityFilePath, isEntityId, KINDS_DIR, orderFilePath } from '@core/bundle';
import { patchEntityFile, serializeEntityFile } from '@core/format';
import { childListHolders } from '@core/data';
import { readKind } from './kind-file';
import { loadProject } from './load-project';
import { appendToOrder, removeFromOrder } from './order-file';

const assertKind = (kind: string) => {
  if (!isEntityId(kind)) throw new Error(`id-invalid: invalid kind “${kind}” (${ENTITY_ID_RULE}).`);
};

export const entityFileOf = (dir: string, kind: string, id: string) => {
  assertKind(kind);
  if (!isEntityId(id)) throw new Error(`id-invalid: invalid id “${id}” (${ENTITY_ID_RULE}).`);
  return join(dir, entityFilePath(kind, id));
};

export const orderFileOf = (dir: string, kind: string) => {
  assertKind(kind);
  return join(dir, orderFilePath(kind));
};

export const hasKind = (dir: string, kind: string) => isEntityId(kind) && existsSync(join(dir, KINDS_DIR, `${kind}.yaml`));

export const hasEntity = (dir: string, kind: string, id: string) => existsSync(entityFileOf(dir, kind, id));

export const patchEntity = (dir: string, kind: string, id: string, patch: EntityPatch) => {
  const path = entityFileOf(dir, kind, id);
  if (!existsSync(path)) throw new Error(`There is no entity ${kind}/${id}.`);
  const next = patchEntityFile(readFileSync(path, 'utf8'), readKind(dir, kind), patch);
  writeFileSync(path, next, 'utf8');
};

export const createEntity = (dir: string, kind: string, id: string, data: EntityData) => {
  const path = entityFileOf(dir, kind, id);
  const kindDef = readKind(dir, kind);
  if (existsSync(path)) throw new Error(`Entity ${kind}/${id} already exists.`);
  const withId = kindDef.idField === false || kindDef.idField in data ? data : { [kindDef.idField]: id, ...data };
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, serializeEntityFile(withId, kindDef), 'utf8');
  appendToOrder(dir, kind, id);
};

export const deleteEntity = (dir: string, kind: string, id: string): string[] => {
  const path = entityFileOf(dir, kind, id);
  const holders = childListHolders(loadProject(dir), kind, id).filter((holder) => hasEntity(dir, holder.kind, holder.id));
  for (const holder of holders) patchEntity(dir, holder.kind, holder.id, { set: { [holder.field]: holder.ids } });
  if (existsSync(path)) unlinkSync(path);
  removeFromOrder(dir, kind, id);
  return holders.map((holder) => entityFilePath(holder.kind, holder.id));
};
