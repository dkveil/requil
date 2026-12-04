import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson } from '@server/http';
import { changeTabGroup, createView, deleteView, duplicateView, loadProject, setViewOrder, updateView, type ViewWriteResult } from '@server/project-fs';
import type { ApiHost } from './api-host.types';
import { CreateViewInputSchema, TabGroupChangeSchema, ViewOrderSchema, ViewPatchSchema } from './api-schemas';
import { scheduleIndexRefresh } from './index-refresh';
import { resolveProjectDir } from './project-handlers';

type ViewsRouteParams = { host: ApiHost; projectId: string };

type ViewRouteParams = ViewsRouteParams & { viewId: string };

const CREATED_STATUS = 201;
const OK_STATUS = 200;

const projectDirOf = ({ host, projectId }: ViewsRouteParams, response: ServerResponse) => resolveProjectDir(host, projectId, response);

const sendResult = (response: ServerResponse, result: ViewWriteResult, status = OK_STATUS) =>
  result.error == null ? sendJson(response, status, { id: result.id }) : sendJson(response, result.status, { error: result.error });

const sendWritten = (dir: string, response: ServerResponse, result: ViewWriteResult) => {
  if (result.error == null) scheduleIndexRefresh(dir);
  return sendResult(response, result);
};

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
  const parsed = ViewPatchSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = projectDirOf(params, response);
  if (!dir) return;
  return sendWritten(dir, response, updateView(dir, params.viewId, parsed.data));
};

export const patchTabGroupRoute = async (params: ViewsRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = TabGroupChangeSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = projectDirOf(params, response);
  if (!dir) return;
  return sendWritten(dir, response, changeTabGroup(dir, parsed.data));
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
