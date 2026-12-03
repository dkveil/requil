import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ProjectPayload, RegistryPayload } from '@core/model';
import { readJsonBody, sendJson } from '@server/http';
import { loadProject, writeAgentDocs } from '@server/project-fs';
import { createProject, listRegistryProjects, listTemplates, toRegistryEntry, type RegistryProject } from '@server/registry';
import { readLayout, readUiState, UI_FILE_SCHEMAS, writeUiFile, type UiFileKind } from '@server/ui-state';
import type { ApiHost } from './api-host.types';
import { CreateProjectInputSchema } from './api-schemas';
import { resolvePluginRefs } from './plugin-refs';
import { isRepositoryInput, postRepositoryProject } from './repository-project-handler';

export const findRegistryProject = (host: ApiHost, projectId: string): RegistryProject | null =>
  listRegistryProjects(host.registryPath).find((project) => project.id === projectId) ?? null;

export const sendProjectNotFound = (response: ServerResponse, projectId: string) =>
  sendJson(response, 404, { error: `there is no project "${projectId}" in the registry` });

export const resolveProjectDir = (host: ApiHost, projectId: string, response: ServerResponse): string | null => {
  const project = findRegistryProject(host, projectId);
  if (!project) sendProjectNotFound(response, projectId);
  return project?.dir ?? null;
};

export const getRegistry = (host: ApiHost, response: ServerResponse) => {
  const payload: RegistryPayload = {
    projects: listRegistryProjects(host.registryPath).map(toRegistryEntry),
    templates: listTemplates(host.toolRoot),
  };
  sendJson(response, 200, payload);
};

const refreshAgentDocs = (dir: string) => {
  try {
    writeAgentDocs(dir);
  } catch (error) {
    return error;
  }
  return null;
};

export const postProject = async (host: ApiHost, request: IncomingMessage, response: ServerResponse) => {
  const body = await readJsonBody(request);
  if (isRepositoryInput(body)) return postRepositoryProject(host, body, response);
  const parsed = CreateProjectInputSchema.safeParse(body);
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const result = createProject({ input: parsed.data, registryPath: host.registryPath, toolRoot: host.toolRoot });
  if (result.error != null) return sendJson(response, result.status, { error: result.error });
  host.refreshWatchRoots();
  refreshAgentDocs(result.project.dir);
  return sendJson(response, 201, { project: toRegistryEntry(result.project) });
};

export const getProject = (host: ApiHost, projectId: string, response: ServerResponse) => {
  const project = findRegistryProject(host, projectId);
  if (!project) return sendProjectNotFound(response, projectId);
  const bundle = loadProject(project.dir);
  const { plugins, findings } = resolvePluginRefs(project.dir, bundle.project.plugins ?? []);
  const payload: ProjectPayload = {
    bundle: findings.length ? { ...bundle, findings: [...bundle.findings, ...findings] } : bundle,
    ui: readUiState(project.dir),
    layout: readLayout(project.dir),
    plugins,
  };
  return sendJson(response, 200, payload);
};

export const putUiFile = async (host: ApiHost, projectId: string, kind: UiFileKind, request: IncomingMessage, response: ServerResponse) => {
  const project = findRegistryProject(host, projectId);
  if (!project) return sendProjectNotFound(response, projectId);
  const parsed = UI_FILE_SCHEMAS[kind].safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  writeUiFile(project.dir, kind, parsed.data);
  return sendJson(response, 200, { ok: true });
};
