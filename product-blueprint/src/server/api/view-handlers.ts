import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson } from '@server/http';
import { createView, deleteView, duplicateView, loadProject, renameView, setViewOrder, type ViewWriteResult } from '@server/project-fs';
import type { ApiHost } from './api-host.types';
import { CreateViewInputSchema, RenameViewSchema, ViewOrderSchema } from './api-schemas';
import { findRegistryProject, sendProjectNotFound } from './project-handlers';

type ViewsRouteParams = { host: ApiHost; projectId: string };

type ViewRouteParams = ViewsRouteParams & { viewId: string };

const CREATED_STATUS = 201;
const OK_STATUS = 200;

const projectDirOf = ({ host, projectId }: ViewsRouteParams, response: ServerResponse) => {
  const project = findRegistryProject(host, projectId);
  if (!project) sendProjectNotFound(response, projectId);
  return project?.dir ?? null;
};

const sendResult = (response: ServerResponse, result: ViewWriteResult, status = OK_STATUS) =>
  result.error == null ? sendJson(response, status, { id: result.id }) : sendJson(response, result.status, { error: result.error });

export const postViewRoute = async (params: ViewsRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = CreateViewInputSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = projectDirOf(params, response);
  if (!dir) return;
  return sendResult(response, createView(dir, loadProject(dir), parsed.data), CREATED_STATUS);
};

export const putViewOrderRoute = async (params: ViewsRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = ViewOrderSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = projectDirOf(params, response);
  if (!dir) return;
  return sendResult(response, setViewOrder(dir, parsed.data.order));
};

export const patchViewRoute = async (params: ViewRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = RenameViewSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = projectDirOf(params, response);
  if (!dir) return;
  return sendResult(response, renameView(dir, params.viewId, parsed.data.name));
};

export const duplicateViewRoute = (params: ViewRouteParams, response: ServerResponse) => {
  const dir = projectDirOf(params, response);
  if (!dir) return;
  return sendResult(response, duplicateView(dir, params.viewId), CREATED_STATUS);
};

export const deleteViewRoute = (params: ViewRouteParams, response: ServerResponse) => {
  const dir = projectDirOf(params, response);
  if (!dir) return;
  return sendResult(response, deleteView(dir, params.viewId));
};
