import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { readJsonBody, sendJson } from '@server/http';
import { isEntityId } from '@core/bundle';
import type { CreatedTreeStep } from '@core/model';
import {
  deleteEntity,
  entityFileOf,
  entityReferrers,
  hasEntity,
  hasKind,
  orderFileOf,
  patchEntity,
  planEntityCreate,
  plannedPaths,
  referencedError,
  writePlannedEntity,
  writeTreeStep,
  type NewEntityInput,
} from '@server/project-fs';
import type { ApiHost } from './api-host.types';
import { CreateTreeStepInputSchema, EntityDataSchema, EntityPatchSchema, NewEntityBodySchema } from './api-schemas';
import { findRegistryProject, resolveProjectDir, sendProjectNotFound } from './project-handlers';
import { scheduleIndexRefresh } from './index-refresh';
import { markServerWrite } from './server-writes';

type KindRouteParams = { host: ApiHost; projectId: string; kind: string };

type EntityRouteParams = KindRouteParams & { entityId: string };

const FORCE_PARAM = 'force';
const FORCE_VALUES = new Set(['', '1', 'true']);

const resolveKindTarget = ({ host, projectId, kind }: KindRouteParams, response: ServerResponse) => {
  if (!isEntityId(kind)) {
    sendJson(response, 400, { error: 'invalid kind' });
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

const resolveEntityTarget = (params: EntityRouteParams, response: ServerResponse) => {
  if (!isEntityId(params.entityId)) {
    sendJson(response, 400, { error: 'invalid kind or entity id' });
    return null;
  }
  return resolveKindTarget(params, response);
};

const markEntityWrite = (dir: string, { kind, entityId }: EntityRouteParams) => markServerWrite([entityFileOf(dir, kind, entityId)]);

const markEntityAndOrderWrite = (dir: string, { kind, entityId }: EntityRouteParams) =>
  markServerWrite([entityFileOf(dir, kind, entityId), orderFileOf(dir, kind)]);

const sendEntityNotFound = (response: ServerResponse, { kind, entityId }: EntityRouteParams) =>
  sendJson(response, 404, { error: `there is no entity ${kind}/${entityId}` });

const isForced = (request: IncomingMessage) => {
  const value = new URL(request.url ?? '/', 'http://localhost').searchParams.get(FORCE_PARAM);
  return value != null && FORCE_VALUES.has(value);
};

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

const createChecked = (dir: string, input: NewEntityInput, response: ServerResponse) => {
  const planned = planEntityCreate(dir, input);
  if (planned.error != null) return sendJson(response, planned.status, { error: planned.error, findings: planned.findings });
  markServerWrite(plannedPaths(dir, planned));
  writePlannedEntity(dir, planned);
  scheduleIndexRefresh(dir);
  return sendJson(response, 201, { kind: input.kind, id: planned.id });
};

export const postEntitiesRoute = async (params: KindRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = NewEntityBodySchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = resolveKindTarget(params, response);
  if (!dir) return;
  return createChecked(dir, { kind: params.kind, id: parsed.data.id, data: parsed.data.data }, response);
};

export const createEntityRoute = async (params: EntityRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = EntityDataSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = resolveEntityTarget(params, response);
  if (!dir) return;
  if (hasEntity(dir, params.kind, params.entityId)) return sendJson(response, 409, { error: `entity ${params.kind}/${params.entityId} already exists` });
  return createChecked(dir, { kind: params.kind, id: params.entityId, data: parsed.data }, response);
};

export const deleteEntityRoute = (params: EntityRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const dir = resolveEntityTarget(params, response);
  if (!dir) return;
  if (!hasEntity(dir, params.kind, params.entityId)) return sendEntityNotFound(response, params);
  const referrers = entityReferrers(dir, params.kind, params.entityId);
  if (referrers.length && !isForced(request)) return sendJson(response, 409, { error: referencedError(params.kind, params.entityId, referrers), referrers });
  markEntityAndOrderWrite(dir, params);
  deleteEntity(dir, params.kind, params.entityId);
  scheduleIndexRefresh(dir);
  return sendJson(response, 200, { ok: true, referrers });
};

export const postTreeStepRoute = async ({ host, projectId }: { host: ApiHost; projectId: string }, request: IncomingMessage, response: ServerResponse) => {
  const parsed = CreateTreeStepInputSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = resolveProjectDir(host, projectId, response);
  if (!dir) return;
  const result = writeTreeStep(dir, parsed.data);
  markServerWrite(result.written.map((file) => path.join(dir, file)));
  if (result.written.length) scheduleIndexRefresh(dir);
  if (result.error != null) return sendJson(response, result.status, { error: result.error, written: result.written });
  const payload: CreatedTreeStep = { kind: parsed.data.kind, id: result.id, written: result.written };
  return sendJson(response, 201, payload);
};
