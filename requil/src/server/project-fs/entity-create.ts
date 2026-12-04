import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildBundle, ENTITY_ID_RULE, entityFilePath, isEntityId, orderFilePath } from '@core/bundle';
import { orderEntityData, readPath, titleFieldOf } from '@core/data';
import { patchEntityFile, serializeEntityFile } from '@core/format';
import type { Bundle, EntityData, EntityPatch, Finding, KindDef, ProjectFiles } from '@core/model';
import { checkProject } from '@core/views';
import { uniqueSlug } from '@shared/lib/slugify';
import { hasKind } from './entity-files';
import { readKind } from './kind-file';
import { loadProject } from './load-project';
import { appendedOrderText, orderText } from './order-file';
import { readProjectFiles } from './read-project-files';

export type NewEntityInput = { kind: string; id?: string; data: EntityData };

export type PlannedEntity = { id: string; files: ProjectFiles };

export type NewEntityResult = ({ error: null } & PlannedEntity) | { id: null; status: 400 | 404 | 409; error: string; findings: Finding[] };

const refuse = (status: 400 | 404 | 409, error: string, findings: Finding[] = []): NewEntityResult => ({ id: null, status, error, findings });

const isBlank = (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) || (Array.isArray(value) && !value.length);

const filledData = (data: EntityData): EntityData => Object.fromEntries(Object.entries(data).filter(([, value]) => !isBlank(value)));

const derivedId = (kind: KindDef, data: EntityData, taken: Set<string>) => {
  const field = titleFieldOf(kind);
  const title = field ? readPath(data, field) : null;
  return uniqueSlug(typeof title === 'string' && title.trim() ? title : kind.id, taken);
};

const orderFileText = (files: ProjectFiles, bundle: Bundle, kind: string, id: string): string | null => {
  const current = files[orderFilePath(kind)];
  if (current != null) return appendedOrderText(current, id);
  const existing = (bundle.entities[kind] ?? []).map((entity) => entity.id);
  return existing.length ? orderText([...existing, id]) : null;
};

const planEntity = (files: ProjectFiles, bundle: Bundle, kindDef: KindDef, input: NewEntityInput): NewEntityResult => {
  const taken = new Set((bundle.entities[kindDef.id] ?? []).map((entity) => entity.id));
  const data = filledData(input.data);
  const requested = input.id?.trim();
  if (requested && !isEntityId(requested)) return refuse(400, `id-invalid: invalid id “${requested}” (${ENTITY_ID_RULE}).`);
  const id = requested || derivedId(kindDef, data, taken);
  if (taken.has(id) || entityFilePath(kindDef.id, id) in files) return refuse(409, `entity ${kindDef.id}/${id} already exists`);
  const order = orderFileText(files, bundle, kindDef.id, id);
  return {
    id,
    error: null,
    files: {
      [entityFilePath(kindDef.id, id)]: serializeEntityFile(orderEntityData(kindDef, id, data), kindDef),
      ...(order == null ? {} : { [orderFilePath(kindDef.id)]: order }),
    },
  };
};

const entityErrors = (files: ProjectFiles, bundle: Bundle, kind: string, planned: PlannedEntity): Finding[] => {
  const next = buildBundle({ ...files, ...planned.files }, bundle.root);
  next.linked = bundle.linked;
  return checkProject(next, { reportUnknownViewTypes: false }).filter((finding) => finding.level === 'error' && finding.kind === kind && finding.id === planned.id);
};

const describeErrors = (findings: Finding[]) => findings.map((finding) => finding.message).join('; ');

export const planEntityCreateIn = (dir: string, files: ProjectFiles, bundle: Bundle, kindDef: KindDef, input: NewEntityInput): NewEntityResult => {
  const planned = planEntity(files, bundle, kindDef, input);
  if (planned.error != null) return planned;
  if (existsSync(join(dir, entityFilePath(kindDef.id, planned.id)))) return refuse(409, `entity ${kindDef.id}/${planned.id} already exists`);
  const errors = entityErrors(files, bundle, kindDef.id, planned);
  return errors.length ? refuse(400, describeErrors(errors), errors) : planned;
};

export const planEntityCreate = (dir: string, input: NewEntityInput): NewEntityResult => {
  if (!hasKind(dir, input.kind)) return refuse(404, `unknown kind "${input.kind}"`);
  const kindDef = readKind(dir, input.kind);
  const bundle = loadProject(dir);
  return planEntityCreateIn(dir, readProjectFiles(dir), bundle, kindDef, input);
};

export const planEntityPatchIn = (dir: string, files: ProjectFiles, bundle: Bundle, kind: string, id: string, patch: EntityPatch): NewEntityResult => {
  const path = entityFilePath(kind, id);
  const current = files[path];
  if (current == null) return refuse(404, `there is no entity ${kind}/${id}`);
  const planned = { id, files: { [path]: patchEntityFile(current, readKind(dir, kind), patch) } };
  const errors = entityErrors(files, bundle, kind, planned);
  return errors.length ? refuse(400, describeErrors(errors), errors) : { ...planned, error: null };
};

export const planEntityPatch = (dir: string, kind: string, id: string, patch: EntityPatch): NewEntityResult => {
  if (!hasKind(dir, kind)) return refuse(404, `unknown kind "${kind}"`);
  if (!isEntityId(id)) return refuse(400, `id-invalid: invalid id “${id}” (${ENTITY_ID_RULE}).`);
  const files = readProjectFiles(dir);
  return planEntityPatchIn(dir, files, loadProject(dir), kind, id, patch);
};

export const plannedPaths = (dir: string, planned: PlannedEntity) => Object.keys(planned.files).map((path) => join(dir, path));

export const writePlannedEntity = (dir: string, planned: PlannedEntity) => {
  for (const [path, text] of Object.entries(planned.files)) {
    const target = join(dir, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text, 'utf8');
  }
};
