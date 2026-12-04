import { readPath } from '@core/data';
import type { Bundle, EntityData } from '@core/model';

export type WhereCondition = { path: string; negate: boolean; values: string[] };

export type WhereParse = { conditions: WhereCondition[]; error: null } | { conditions: null; error: string };

const WHERE_PATTERN = /^([A-Za-z0-9_.-]+)(!?=)(.*)$/;

export const parseWhere = (expressions: string[]): WhereParse => {
  const conditions: WhereCondition[] = [];
  for (const expression of expressions) {
    const match = WHERE_PATTERN.exec(expression.trim());
    if (!match) return { conditions: null, error: `--where needs field=value or field!=value, got “${expression}”.` };
    const [, path = '', operator = '=', raw = ''] = match;
    const values = raw
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    conditions.push({ path, negate: operator === '!=', values });
  }
  return { conditions, error: null };
};

const scalarText = (value: unknown): string | null => {
  if (typeof value === 'string') return value.trim() || null;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return null;
};

export const fieldTexts = (data: EntityData, path: string): string[] => {
  const value = readPath(data, path);
  const items = Array.isArray(value) ? value : [value];
  return items.flatMap((item) => {
    const text = scalarText(item);
    return text == null ? [] : [text];
  });
};

const sameValue = (actual: string, wanted: string) => actual === wanted || wanted.endsWith(`/${actual}`);

const matchesCondition = (data: EntityData, condition: WhereCondition) => {
  const texts = fieldTexts(data, condition.path);
  const hit = condition.values.length ? texts.some((text) => condition.values.some((wanted) => sameValue(text, wanted))) : !texts.length;
  return condition.negate ? !hit : hit;
};

export const matchesWhere = (data: EntityData | null, conditions: WhereCondition[]) => !conditions.length || (data != null && conditions.every((condition) => matchesCondition(data, condition)));

const COMMON_FIELDS = ['id', 'state', 'evidence'];

export const unknownWhereFields = (bundle: Bundle, kinds: string[], paths: string[]) =>
  paths.filter((path) => {
    const head = path.split('.')[0] ?? path;
    return !COMMON_FIELDS.includes(head) && !kinds.some((kind) => head in (bundle.kinds[kind]?.fields ?? {}));
  });

export const entityDataOf = (bundle: Bundle, kind: string, id: string): EntityData | null => bundle.entities[kind]?.find((entity) => entity.id === id)?.data ?? null;
