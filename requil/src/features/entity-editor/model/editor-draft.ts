import type { EntityData, EntityPatch } from '@core/model';
import { isRecord } from '@core/data';
import { getPath } from '@core/format';
import type { EditorField } from './editor-fields';

export type DraftValue = string | boolean;

export type Draft = Record<string, DraftValue>;

export type DraftErrors = Record<string, string>;

const LINE_BREAK = /\r?\n/;

export const toDraftValue = (field: EditorField, value: unknown): DraftValue => {
  if (field.control === 'boolean') return value === true;
  if (field.control === 'lines') return Array.isArray(value) ? value.map(String).join('\n') : '';
  if (value == null) return '';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
};

export const createDraft = (fields: EditorField[], data: EntityData): Draft =>
  Object.fromEntries(fields.map((field) => [field.key, toDraftValue(field, getPath(data, field.key))]));

type ParsedValue = { value: unknown; error: null } | { value: null; error: string };

const parseDraftValue = (field: EditorField, draft: DraftValue, original: unknown): ParsedValue => {
  if (field.control === 'boolean') return { value: draft === true ? true : original === false ? false : null, error: null };
  const text = String(draft);
  if (field.control === 'lines') {
    const lines = text.split(LINE_BREAK).map((line) => line.trim()).filter(Boolean);
    return { value: lines.length ? lines : null, error: null };
  }
  const trimmed = text.trim();
  if (!trimmed) return field.required ? { value: null, error: 'This field is required.' } : { value: null, error: null };
  if (field.control === 'number') {
    const number = Number(trimmed);
    return Number.isFinite(number) ? { value: number, error: null } : { value: null, error: 'This is not a number.' };
  }
  return { value: trimmed, error: null };
};

const isSame = (left: unknown, right: unknown) => JSON.stringify(left ?? null) === JSON.stringify(right ?? null);

export type BuiltPatch = { patch: EntityPatch; errors: DraftErrors; isEmpty: boolean };

type BuildEntityPatchParams = { fields: EditorField[]; data: EntityData; initial: Draft; draft: Draft };

export const isTouched = (field: EditorField, initial: Draft, draft: Draft) => (draft[field.key] ?? '') !== (initial[field.key] ?? '');

export const buildEntityPatch = ({ fields, data, initial, draft }: BuildEntityPatchParams): BuiltPatch => {
  const set: Record<string, unknown> = {};
  const unset: string[] = [];
  const errors: DraftErrors = {};
  for (const field of fields) {
    if (field.control === 'readonly' || !isTouched(field, initial, draft)) continue;
    const original = getPath(data, field.key);
    const parsed = parseDraftValue(field, draft[field.key] ?? '', original);
    if (parsed.error != null) {
      errors[field.key] = parsed.error;
      continue;
    }
    if (isSame(parsed.value, original)) continue;
    if (parsed.value == null) unset.push(field.key);
    else set[field.key] = parsed.value;
  }
  const patch: EntityPatch = {
    ...(Object.keys(set).length ? { set } : {}),
    ...(unset.length ? { unset } : {}),
  };
  return { patch, errors, isEmpty: !patch.set && !patch.unset };
};

const PATH_SEPARATOR = '.';

const assignPath = (data: EntityData, key: string, value: unknown) => {
  const parts = key.split(PATH_SEPARATOR);
  const last = parts.pop() ?? key;
  let target: Record<string, unknown> = data;
  for (const part of parts) {
    const next = target[part];
    const child: Record<string, unknown> = isRecord(next) ? next : {};
    target[part] = child;
    target = child;
  }
  target[last] = value;
};

export type BuiltData = { data: EntityData; errors: DraftErrors };

export const buildEntityData = (fields: EditorField[], draft: Draft): BuiltData => {
  const data: EntityData = {};
  const errors: DraftErrors = {};
  for (const field of fields) {
    if (field.control === 'readonly') continue;
    const parsed = parseDraftValue(field, draft[field.key] ?? '', null);
    if (parsed.error != null) errors[field.key] = parsed.error;
    else if (parsed.value != null) assignPath(data, field.key, parsed.value);
  }
  return { data, errors };
};
