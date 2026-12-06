import { parse } from 'yaml';
import type { EntityData, FieldDef, KindDef } from '@core/model';

const TITLE_FIELDS = ['name', 'title'];
const LIST_INPUT_SEPARATOR = ',';
const BOOLEAN_INPUTS: Record<string, boolean> = { true: true, false: false };

const isTextual = (def: FieldDef | undefined) => def?.type === 'string' || def?.type === 'text';

const stringFields = (kind: KindDef) => Object.entries(kind.fields).filter(([key, def]) => key !== kind.idField && def.type === 'string');

export const titleFieldOf = (kind: KindDef): string | null => {
  const named = TITLE_FIELDS.find((key) => isTextual(kind.fields[key]));
  if (named) return named;
  const fields = stringFields(kind);
  return (fields.find(([, def]) => def.required) ?? fields[0])?.[0] ?? null;
};

export const orderEntityData = (kind: KindDef, id: string, data: EntityData): EntityData => {
  const idEntries: [string, unknown][] = kind.idField === false ? [] : [[kind.idField, id]];
  const declared = Object.keys(kind.fields).filter((key) => key !== kind.idField && key in data).map((key): [string, unknown] => [key, data[key]]);
  const rest = Object.entries(data).filter(([key]) => key !== kind.idField && !(key in kind.fields));
  return Object.fromEntries([...idEntries, ...declared, ...rest]);
};

const parseScalarInput = (def: FieldDef | undefined, raw: string): unknown => {
  if (def?.type === 'number') {
    const number = Number(raw);
    return raw.trim() && Number.isFinite(number) ? number : raw;
  }
  if (def?.type === 'boolean') return BOOLEAN_INPUTS[raw] ?? raw;
  return raw;
};

const COMMON_INPUT_DEFS: Record<string, FieldDef> = { temporary: { type: 'boolean' } };

export const inputDefOf = (kind: KindDef | undefined, key: string): FieldDef | undefined => kind?.fields[key] ?? COMMON_INPUT_DEFS[key];

export const parseFieldInput = (def: FieldDef | undefined, raw: string): unknown => {
  if (def?.type !== 'list') return parseScalarInput(def, raw);
  return raw
    .split(LIST_INPUT_SEPARATOR)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => parseScalarInput(def.of, item));
};

const EVIDENCE_KEY = 'evidence';

const parseEvidenceInput = (raw: string): unknown => {
  try {
    const value: unknown = parse(raw);
    if (Array.isArray(value)) return value;
    return value != null && typeof value === 'object' ? [value] : raw;
  } catch {
    return raw;
  }
};

export const parseAssignmentValue = (kind: KindDef | undefined, key: string, raw: string): unknown =>
  key === EVIDENCE_KEY && !kind?.fields[key] ? parseEvidenceInput(raw) : parseFieldInput(inputDefOf(kind, key), raw);
