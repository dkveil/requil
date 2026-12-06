import type {
  ConceptBrief,
  ConceptPatch,
  CreateAreaConceptInput,
  CreateConceptInput,
  CreatedAreaConcept,
  CreatedConcept,
  CreatedView,
  CreateProjectInput,
  CreateViewInput,
  CreatedEntity,
  EntityPatch,
  NewEntityRequest,
  LayoutState,
  PlanAreaInput,
  PlannedArea,
  CreateTreeStepInput,
  CreatedTreeStep,
  ProjectPayload,
  RegistryEntry,
  RegistryPayload,
  TabGroupChange,
  UiState,
  ViewPatch,
} from '@core/model';
import { z, type ZodType } from '@shared/lib/zod-setup';
import {
  ApiErrorSchema,
  ConceptBriefSchema,
  CreatedAreaConceptSchema,
  CreatedConceptSchema,
  CreatedEntitySchema,
  CreatedProjectSchema,
  CreatedViewSchema,
  PlannedAreaSchema,
  CreatedTreeStepSchema,
  ProjectPayloadSchema,
  RegistryPayloadSchema,
} from './project-api.schema';

const JSON_HEADERS = { 'content-type': 'application/json' };

export const projectUrl = (projectId: string) => `/api/projects/${encodeURIComponent(projectId)}`;

const entityUrl = (projectId: string, kind: string, id: string) =>
  `${projectUrl(projectId)}/entities/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`;

const readBody = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch (error) {
    return null;
  }
};

export const requestJson = async <T>(url: string, schema: ZodType<T>, init?: RequestInit): Promise<T> => {
  const response = await fetch(url, init);
  const body = await readBody(response);
  if (!response.ok) {
    const apiError = ApiErrorSchema.safeParse(body);
    throw new Error(apiError.success ? apiError.data.error : `${init?.method ?? 'GET'} ${url}: HTTP ${response.status}`);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new Error(`${url}: response does not match the contract (${parsed.error.message})`);
  return parsed.data;
};

const OkSchema = z.unknown();

type SendOptions = { keepalive?: boolean };

const sendJson = (url: string, method: string, body: unknown, { keepalive = false }: SendOptions = {}) =>
  requestJson(url, OkSchema, { method, headers: JSON_HEADERS, body: JSON.stringify(body), keepalive });

export const fetchRegistry = (): Promise<RegistryPayload> => requestJson('/api/registry', RegistryPayloadSchema);

export const fetchProject = (projectId: string): Promise<ProjectPayload> => requestJson(projectUrl(projectId), ProjectPayloadSchema);

export const postProject = async (input: CreateProjectInput): Promise<RegistryEntry> => {
  const created = await requestJson('/api/projects', CreatedProjectSchema, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return created.project;
};

export const putUiState = (projectId: string, state: UiState, options?: SendOptions) =>
  sendJson(`${projectUrl(projectId)}/ui/state`, 'PUT', state, options);

export const putLayout = (projectId: string, layout: LayoutState, options?: SendOptions) =>
  sendJson(`${projectUrl(projectId)}/ui/layout`, 'PUT', layout, options);

export const patchEntityRequest = (projectId: string, kind: string, id: string, patch: EntityPatch) =>
  sendJson(entityUrl(projectId, kind, id), 'PATCH', patch);

const kindUrl = (projectId: string, kind: string) => `${projectUrl(projectId)}/entities/${encodeURIComponent(kind)}`;

const FORCE_QUERY = '?force=true';

export const createEntityRequest = (projectId: string, kind: string, input: NewEntityRequest): Promise<CreatedEntity> =>
  requestJson(kindUrl(projectId, kind), CreatedEntitySchema, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(input) });

export const deleteEntityRequest = (projectId: string, kind: string, id: string, force = false) =>
  requestJson(`${entityUrl(projectId, kind, id)}${force ? FORCE_QUERY : ''}`, OkSchema, { method: 'DELETE' });

const viewsUrl = (projectId: string) => `${projectUrl(projectId)}/views`;

const viewUrl = (projectId: string, viewId: string) => `${viewsUrl(projectId)}/${encodeURIComponent(viewId)}`;

const sendFor = <T>(schema: ZodType<T>, url: string, method: string, body?: unknown): Promise<T> =>
  requestJson(url, schema, body == null ? { method } : { method, headers: JSON_HEADERS, body: JSON.stringify(body) });

const sendView = (url: string, method: string, body?: unknown): Promise<CreatedView> => sendFor(CreatedViewSchema, url, method, body);

export const createViewRequest = (projectId: string, input: CreateViewInput) => sendView(viewsUrl(projectId), 'POST', input);

export const reorderViewsRequest = (projectId: string, order: string[]) => sendView(viewsUrl(projectId), 'PUT', { order });

export const updateViewRequest = (projectId: string, viewId: string, patch: ViewPatch) => sendView(viewUrl(projectId, viewId), 'PATCH', patch);

export const changeTabGroupRequest = (projectId: string, change: TabGroupChange) => sendView(viewsUrl(projectId), 'PATCH', change);

export const duplicateViewRequest = (projectId: string, viewId: string) => sendView(viewUrl(projectId, viewId), 'POST', {});

export const deleteViewRequest = (projectId: string, viewId: string) => sendView(viewUrl(projectId, viewId), 'DELETE');

const conceptsUrl = (projectId: string) => `${projectUrl(projectId)}/concepts`;

const conceptUrl = (projectId: string, conceptId: string) => `${conceptsUrl(projectId)}/${encodeURIComponent(conceptId)}`;

const briefQuery = (features: string[], stageId?: string) => {
  const parts = [...(features.length ? [`features=${features.map(encodeURIComponent).join(',')}`] : []), ...(stageId ? [`stage=${encodeURIComponent(stageId)}`] : [])];
  return parts.length ? `?${parts.join('&')}` : '';
};

const sendConcept = (url: string, method: string, body?: unknown): Promise<CreatedConcept> => sendFor(CreatedConceptSchema, url, method, body);

export const createConceptRequest = (projectId: string, input: CreateConceptInput) => sendConcept(conceptsUrl(projectId), 'POST', input);

export const createAreaConceptRequest = (projectId: string, input: CreateAreaConceptInput): Promise<CreatedAreaConcept> =>
  sendFor(CreatedAreaConceptSchema, `${projectUrl(projectId)}/concepts-from-area`, 'POST', input);

export const createTreeStepRequest = (projectId: string, input: CreateTreeStepInput): Promise<CreatedTreeStep> =>
  sendFor(CreatedTreeStepSchema, `${projectUrl(projectId)}/tree-steps`, 'POST', input);

export const planAreaRequest = (projectId: string, input: PlanAreaInput): Promise<PlannedArea> =>
  sendFor(PlannedAreaSchema, `${projectUrl(projectId)}/area-plan`, 'POST', input);

export const patchConceptRequest = (projectId: string, conceptId: string, patch: ConceptPatch) =>
  sendConcept(conceptUrl(projectId, conceptId), 'PATCH', patch);

export const deleteConceptRequest = (projectId: string, conceptId: string) => sendConcept(conceptUrl(projectId, conceptId), 'DELETE');

export const fetchConceptBriefRequest = (projectId: string, conceptId: string, features: string[], stageId?: string): Promise<ConceptBrief> =>
  requestJson(`${conceptUrl(projectId, conceptId)}/brief${briefQuery(features, stageId)}`, ConceptBriefSchema);
