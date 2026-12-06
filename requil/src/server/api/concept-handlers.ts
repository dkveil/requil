import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildConceptBrief, findStage } from '@core/concepts';
import type { ConceptBrief, CreatedAreaConcept, CreatedConcept, PlannedArea } from '@core/model';
import { readJsonBody, sendJson } from '@server/http';
import { createAreaConcept, createConcept, deleteConcept, loadProject, readProjectFiles, updateConcept, writeAreaStage, type ConceptWriteResult } from '@server/project-fs';
import type { ApiHost } from './api-host.types';
import { ConceptPatchSchema, CreateAreaConceptInputSchema, CreateConceptInputSchema, PlanAreaInputSchema } from './api-schemas';
import { scheduleIndexRefresh } from './index-refresh';
import { resolveProjectDir } from './project-handlers';
import { markServerWrite } from './server-writes';

type ConceptsRouteParams = { host: ApiHost; projectId: string };

type ConceptRouteParams = ConceptsRouteParams & { conceptId: string };

const CREATED_STATUS = 201;
const OK_STATUS = 200;
const FEATURES_PARAM = 'features';
const STAGE_PARAM = 'stage';
const FEATURES_SEPARATOR = ',';

const projectDirOf = ({ host, projectId }: ConceptsRouteParams, response: ServerResponse) => resolveProjectDir(host, projectId, response);

const sendResult = (response: ServerResponse, result: ConceptWriteResult, status = OK_STATUS) => {
  if (result.error != null) return sendJson(response, result.status, { error: result.error });
  const payload: CreatedConcept = { id: result.id };
  return sendJson(response, status, payload);
};

const searchParamsOf = (request: IncomingMessage) => new URL(request.url ?? '/', 'http://localhost').searchParams;

const requestedFeatures = (request: IncomingMessage): string[] | null => {
  const raw = searchParamsOf(request).get(FEATURES_PARAM);
  if (raw == null) return null;
  return raw
    .split(FEATURES_SEPARATOR)
    .map((id) => id.trim())
    .filter(Boolean);
};

export const postConceptRoute = async (params: ConceptsRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = CreateConceptInputSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = projectDirOf(params, response);
  if (!dir) return;
  return sendResult(response, createConcept(dir, loadProject(dir), parsed.data), CREATED_STATUS);
};

export const patchConceptRoute = async (params: ConceptRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = ConceptPatchSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = projectDirOf(params, response);
  if (!dir) return;
  return sendResult(response, updateConcept(dir, loadProject(dir), params.conceptId, parsed.data));
};

export const deleteConceptRoute = (params: ConceptRouteParams, response: ServerResponse) => {
  const dir = projectDirOf(params, response);
  if (!dir) return;
  return sendResult(response, deleteConcept(dir, params.conceptId));
};

export const getConceptBriefRoute = (params: ConceptRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const dir = projectDirOf(params, response);
  if (!dir) return;
  const bundle = loadProject(dir);
  const concept = bundle.concepts.find((candidate) => candidate.id === params.conceptId);
  if (!concept) return sendJson(response, 404, { error: `There is no concept "${params.conceptId}".` });
  const stageId = searchParamsOf(request).get(STAGE_PARAM);
  const stage = stageId ? findStage(concept, stageId) : null;
  if (stageId && !stage) return sendJson(response, 404, { error: `There is no stage "${stageId}" in concept "${concept.id}".` });
  const payload: ConceptBrief = {
    text: buildConceptBrief({ bundle, files: readProjectFiles(dir), concept, stage, featureIds: requestedFeatures(request) ?? concept.features }),
  };
  return sendJson(response, OK_STATUS, payload);
};

export const postAreaConceptRoute = async (params: ConceptsRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = CreateAreaConceptInputSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = projectDirOf(params, response);
  if (!dir) return;
  const result = createAreaConcept(dir, parsed.data);
  markServerWrite(result.written.map((file) => path.join(dir, file)));
  if (result.written.length) scheduleIndexRefresh(dir);
  if (result.error != null) return sendJson(response, result.status, { error: result.error, written: result.written });
  const payload: CreatedAreaConcept = { id: result.id, switchId: result.switchId, stageId: result.stageId };
  return sendJson(response, CREATED_STATUS, payload);
};

export const postAreaPlanRoute = async (params: ConceptsRouteParams, request: IncomingMessage, response: ServerResponse) => {
  const parsed = PlanAreaInputSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return sendJson(response, 400, { error: parsed.error.message });
  const dir = projectDirOf(params, response);
  if (!dir) return;
  const result = writeAreaStage(dir, parsed.data);
  markServerWrite(result.written.map((file) => path.join(dir, file)));
  if (result.written.length) scheduleIndexRefresh(dir);
  if (result.error != null) return sendJson(response, result.status, { error: result.error, written: result.written });
  const payload: PlannedArea = { conceptId: result.conceptId, stageId: result.stageId, plannedBy: result.plan.plannedBy, written: result.written };
  return sendJson(response, OK_STATUS, payload);
};
