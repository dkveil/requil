import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson } from '@server/http';
import type { ApiHost } from './api-host.types';
import { parseApiRoute, type ApiRoute } from './api-route';
import { deleteConceptRoute, getConceptBriefRoute, patchConceptRoute, postAreaConceptRoute, postAreaPlanRoute, postConceptRoute } from './concept-handlers';
import { createEntityRoute, deleteEntityRoute, patchEntityRoute, postEntitiesRoute, postTreeStepRoute } from './entity-handlers';
import { getPacksRoute, postProjectPackRoute } from './pack-handlers';
import { getProject, getRegistry, postProject, putUiFile } from './project-handlers';
import { getRepoRoute, postRepoActionRoute } from './repo-handlers';
import { guardApiRequest } from './request-guard';
import { deleteViewRoute, duplicateViewRoute, patchTabGroupRoute, patchViewRoute, postViewRoute, putViewOrderRoute } from './view-handlers';

export type { ApiHost } from './api-host.types';
export { projectsForChangedFiles } from './project-changes';

const sendMethodNotAllowed = (response: ServerResponse) => sendJson(response, 405, { error: 'method not allowed' });

const dispatch = async (host: ApiHost, route: ApiRoute, request: IncomingMessage, response: ServerResponse) => {
  const method = request.method ?? 'GET';
  if (route.name === 'registry') return method === 'GET' ? getRegistry(host, response) : sendMethodNotAllowed(response);
  if (route.name === 'projects') return method === 'POST' ? postProject(host, request, response) : sendMethodNotAllowed(response);
  if (route.name === 'packs') return method === 'GET' ? getPacksRoute(host, response) : sendMethodNotAllowed(response);
  if (route.name === 'project-packs') {
    return method === 'POST' ? postProjectPackRoute(host, route.projectId, request, response) : sendMethodNotAllowed(response);
  }
  if (route.name === 'project') return method === 'GET' ? getProject(host, route.projectId, response) : sendMethodNotAllowed(response);
  if (route.name === 'ui-file') {
    return method === 'PUT' ? putUiFile(host, route.projectId, route.file, request, response) : sendMethodNotAllowed(response);
  }
  if (route.name === 'entities') {
    const params = { host, projectId: route.projectId, kind: route.kind };
    return method === 'POST' ? postEntitiesRoute(params, request, response) : sendMethodNotAllowed(response);
  }
  if (route.name === 'entity') {
    const params = { host, projectId: route.projectId, kind: route.kind, entityId: route.entityId };
    if (method === 'PATCH') return patchEntityRoute(params, request, response);
    if (method === 'POST') return createEntityRoute(params, request, response);
    if (method === 'DELETE') return deleteEntityRoute(params, request, response);
    return sendMethodNotAllowed(response);
  }
  if (route.name === 'views') {
    const params = { host, projectId: route.projectId };
    if (method === 'POST') return postViewRoute(params, request, response);
    if (method === 'PUT') return putViewOrderRoute(params, request, response);
    if (method === 'PATCH') return patchTabGroupRoute(params, request, response);
    return sendMethodNotAllowed(response);
  }
  if (route.name === 'view') {
    const params = { host, projectId: route.projectId, viewId: route.viewId };
    if (method === 'PATCH') return patchViewRoute(params, request, response);
    if (method === 'POST') return duplicateViewRoute(params, response);
    if (method === 'DELETE') return deleteViewRoute(params, response);
    return sendMethodNotAllowed(response);
  }
  if (route.name === 'concepts') {
    return method === 'POST' ? postConceptRoute({ host, projectId: route.projectId }, request, response) : sendMethodNotAllowed(response);
  }
  if (route.name === 'concepts-from-area') {
    return method === 'POST' ? postAreaConceptRoute({ host, projectId: route.projectId }, request, response) : sendMethodNotAllowed(response);
  }
  if (route.name === 'tree-steps') {
    return method === 'POST' ? postTreeStepRoute({ host, projectId: route.projectId }, request, response) : sendMethodNotAllowed(response);
  }
  if (route.name === 'area-plan') {
    return method === 'POST' ? postAreaPlanRoute({ host, projectId: route.projectId }, request, response) : sendMethodNotAllowed(response);
  }
  if (route.name === 'concept') {
    const params = { host, projectId: route.projectId, conceptId: route.conceptId };
    if (method === 'PATCH') return patchConceptRoute(params, request, response);
    if (method === 'DELETE') return deleteConceptRoute(params, response);
    return sendMethodNotAllowed(response);
  }
  if (route.name === 'concept-brief') {
    const params = { host, projectId: route.projectId, conceptId: route.conceptId };
    return method === 'GET' ? getConceptBriefRoute(params, request, response) : sendMethodNotAllowed(response);
  }
  if (route.name === 'repo') return method === 'GET' ? getRepoRoute({ host, projectId: route.projectId }, response) : sendMethodNotAllowed(response);
  if (route.name === 'repo-action') {
    return method === 'POST' ? postRepoActionRoute({ host, projectId: route.projectId }, route.action, request, response) : sendMethodNotAllowed(response);
  }
  return sendJson(response, 404, { error: 'unknown API address' });
};

export const handleApiRequest = async (host: ApiHost, request: IncomingMessage, response: ServerResponse) => {
  const rejection = guardApiRequest(request);
  if (rejection) return sendJson(response, rejection.status, { error: rejection.error });
  const url = new URL(request.url ?? '/', 'http://localhost');
  try {
    await dispatch(host, parseApiRoute(url.pathname), request, response);
  } catch (error) {
    if (response.headersSent) return;
    const status = error instanceof URIError || error instanceof SyntaxError ? 400 : 500;
    sendJson(response, status, { error: error instanceof Error ? error.message : String(error) });
  }
};
