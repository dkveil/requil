import { orderFilePath } from '@core/bundle';
import { readPath } from '@core/data';
import type { Bundle, CreateTreeStepInput, ProjectFiles, TreeStepAnchor, TreeStepParent } from '@core/model';
import { partialFailureText, reasonOf } from './area-target-write';
import { planEntityCreateIn, planEntityPatchIn, writePlannedEntity, type NewEntityResult, type PlannedEntity } from './entity-create';
import { hasKind } from './entity-files';
import { readKind } from './kind-file';
import { loadProject } from './load-project';
import { insertedOrderText, orderText } from './order-file';
import { readProjectFiles } from './read-project-files';

type RefusalStatus = 400 | 404 | 409;

type Refusal = { id: null; status: RefusalStatus; error: string };

export type TreeStepStaging = { id: string; planned: PlannedEntity[]; error: null } | Refusal;

export type TreeStepWriteResult = { id: string; written: string[]; error: null } | { id: null; status: RefusalStatus | 500; error: string; written: string[] };

const refuse = (status: RefusalStatus, error: string): Refusal => ({ id: null, status, error });

const refusalText = (refused: Extract<NewEntityResult, { id: null }>) => (refused.findings.length ? refused.findings.map((finding) => finding.message).join('; ') : refused.error);

const entityOf = (bundle: Bundle, kind: string, id: string) => (bundle.entities[kind] ?? []).find((entity) => entity.id === id) ?? null;

const listWith = (current: unknown, id: string, after: string | undefined) => {
  const ids = Array.isArray(current) ? current.filter((item): item is string => typeof item === 'string') : [];
  const index = after ? ids.indexOf(after) : -1;
  return index < 0 ? [...ids, id] : [...ids.slice(0, index + 1), id, ...ids.slice(index + 1)];
};

const placeInOrder = (files: ProjectFiles, bundle: Bundle, planned: PlannedEntity, kind: string, after: string): PlannedEntity => {
  const path = orderFilePath(kind);
  const current = files[path];
  const existing = (bundle.entities[kind] ?? []).map((entity) => entity.id);
  const text = current != null ? insertedOrderText(current, planned.id, after) : orderText(listWith(existing, planned.id, after));
  return { ...planned, files: { ...planned.files, [path]: text } };
};

const parentPatch = (bundle: Bundle, parent: TreeStepParent, id: string) => {
  const entity = entityOf(bundle, parent.kind, parent.id);
  if (!entity) return null;
  return { set: { [parent.field]: listWith(readPath(entity.data, parent.field), id, parent.after) } };
};

const anchorPatch = (bundle: Bundle, anchor: TreeStepAnchor) => {
  const entity = entityOf(bundle, anchor.kind, anchor.id);
  if (!entity) return { error: `The target ${anchor.kind}/${anchor.id} has no entity file.` };
  const current = readPath(entity.data, anchor.field);
  if (typeof current === 'string' && current.trim()) return { patch: null };
  return { patch: { set: { [anchor.field]: anchor.value } } };
};

const stageAnchor = (dir: string, files: ProjectFiles, bundle: Bundle, anchor: TreeStepAnchor): PlannedEntity | null | Refusal => {
  const found = anchorPatch(bundle, anchor);
  if ('error' in found) return refuse(404, found.error ?? '');
  if (!found.patch) return null;
  const planned = planEntityPatchIn(dir, files, bundle, anchor.kind, anchor.id, found.patch);
  return planned.error != null ? refuse(planned.status, `The anchor cannot be set on ${anchor.kind}/${anchor.id}: ${refusalText(planned)}`) : planned;
};

const stageParent = (dir: string, files: ProjectFiles, bundle: Bundle, parent: TreeStepParent, id: string): PlannedEntity | Refusal => {
  const patch = parentPatch(bundle, parent, id);
  if (!patch) return refuse(404, `there is no entity ${parent.kind}/${parent.id}`);
  const planned = planEntityPatchIn(dir, files, bundle, parent.kind, parent.id, patch);
  return planned.error != null ? refuse(planned.status, `${parent.kind}/${parent.id} cannot take the new step: ${refusalText(planned)}`) : planned;
};

const isRefusal = (value: unknown): value is Refusal => typeof value === 'object' && value != null && 'status' in value;

export const stageTreeStep = (dir: string, input: CreateTreeStepInput): TreeStepStaging => {
  if (!hasKind(dir, input.kind)) return refuse(404, `unknown kind "${input.kind}"`);
  if (input.parent && !hasKind(dir, input.parent.kind)) return refuse(404, `unknown kind "${input.parent.kind}"`);
  const bundle = loadProject(dir);
  const files = readProjectFiles(dir);
  const anchor = input.targetAnchor ? stageAnchor(dir, files, bundle, input.targetAnchor) : null;
  if (isRefusal(anchor)) return anchor;
  const withAnchor = anchor ? { ...files, ...anchor.files } : files;
  const created = planEntityCreateIn(dir, withAnchor, bundle, readKind(dir, input.kind), { kind: input.kind, id: input.id, data: input.data });
  if (created.error != null) return refuse(created.status, `The new step is not valid: ${refusalText(created)}`);
  const placed = input.orderAfter ? placeInOrder(files, bundle, created, input.kind, input.orderAfter) : created;
  const parent = input.parent ? stageParent(dir, { ...withAnchor, ...placed.files }, bundle, input.parent, placed.id) : null;
  if (isRefusal(parent)) return parent;
  return { id: placed.id, planned: [...(anchor ? [anchor] : []), placed, ...(parent ? [parent] : [])], error: null };
};

export const writeTreeStep = (dir: string, input: CreateTreeStepInput): TreeStepWriteResult => {
  const staging = stageTreeStep(dir, input);
  if (staging.error != null) return { id: null, status: staging.status, error: staging.error, written: [] };
  const written: string[] = [];
  for (const planned of staging.planned) {
    try {
      writePlannedEntity(dir, planned);
    } catch (error) {
      return { id: null, status: 500, error: partialFailureText(`Writing ${Object.keys(planned.files).join(', ')}`, reasonOf(error), written), written };
    }
    written.push(...Object.keys(planned.files).filter((file) => !written.includes(file)));
  }
  return { id: staging.id, written, error: null };
};
