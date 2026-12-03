import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson } from '@server/http';
import { isEntityId } from '@core/bundle';
import { createEntity, deleteEntity, entityFileOf, hasEntity, hasKind, orderFileOf, patchEntity } from '@server/project-fs';
import type { ApiHost } from './api-host.types';
import { EntityDataSchema, EntityPatchSchema } from './api-schemas';
import { findRegistryProject, sendProjectNotFound } from './project-handlers';
import { scheduleIndexRefresh } from './index-refresh';
import { markServerWrite } from './server-writes';

type EntityRouteParams = { host: ApiHost; projectId: string; kind: string; entityId: string };

const resolveEntityTarget = ({ host, projectId, kind, entityId }: EntityRouteParams, response: ServerResponse) => {
  if (!isEntityId(kind) || !isEntityId(entityId)) {
    sendJson(response, 400, { error: 'invalid kind or entity id' });
    return null;
  }
  const project = findRegistryProject(host, projectId);
  if (!project) {
    sendProjectNotFound(response, projectId);
    return null;
  }
  if (!hasKind(project.dir, kind)) {
    sendJson(response, 404, { error: `unknown kind "${kind}"` });
    return null;
  }
  return project.dir;
};

const markEntityWrite = (dir: string, { kind, entityId }: EntityRouteParams) => markServerWrite([entityFileOf(dir, kind, entityId)]);

const markEntityAndOrderWrite = (dir: string, { kind, entityId }: EntityRouteParams) =>
  markServerWrite([entityFileOf(dir, kind, entityId), orderFileOf(dir, kind)]);

const sendEntityNotFound = (response: ServerResponse, { kind, entityId }: EntityRouteParams) =>
  sendJson(response, 404, { error: `there is no entity ${kind}/${entityId}` });

export const patchEntityRoute = async (params: EntityRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = EntityPatchSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = resolveEntityTarget(params, response);
  if (!dir) return;
  if (!hasEntity(dir, params.kind, params.entityId)) return sendEntityNotFound(response, params);
  markEntityWrite(dir, params);
  patchEntity(dir, params.kind, params.entityId, parsed.data);
  scheduleIndexRefresh(dir);
  return sendJson(response, 200, { ok: true });
};

export const createEntityRoute = async (params: EntityRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = EntityDataSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = resolveEntityTarget(params, response);
  if (!dir) return;
  if (hasEntity(dir, params.kind, params.entityId)) return sendJson(response, 409, { error: `entity ${params.kind}/${params.entityId} already exists` });
  markEntityAndOrderWrite(dir, params);
  createEntity(dir, params.kind, params.entityId, parsed.data);
  scheduleIndexRefresh(dir);
  return sendJson(response, 201, { ok: true });
};

export const deleteEntityRoute = (params: EntityRouteParams, response: ServerResponse) => {
  const dir = resolveEntityTarget(params, response);
  if (!dir) return;
  if (!hasEntity(dir, params.kind, params.entityId)) return sendEntityNotFound(response, params);
  markEntityAndOrderWrite(dir, params);
  deleteEntity(dir, params.kind, params.entityId);
  scheduleIndexRefresh(dir);
  return sendJson(response, 200, { ok: true });
};
