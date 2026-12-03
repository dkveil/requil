import { isRecord } from '@core/data';
import { serializeEntityFile } from '@core/format';
import type { Entity, EntityData, KindDef } from '@core/model';

const EXAMPLE_LIST_ITEMS = 3;
const EXAMPLE_TEXT_CHARS = 160;
const EXAMPLE_MAX_CHARS = 1800;
const ELLIPSIS = '…';

type TrimCounter = { lists: number; texts: number };

const trimValue = (value: unknown, counter: TrimCounter): unknown => {
  if (typeof value === 'string' && value.length > EXAMPLE_TEXT_CHARS) {
    counter.texts += 1;
    return `${value.slice(0, EXAMPLE_TEXT_CHARS).trimEnd()}${ELLIPSIS}`;
  }
  if (Array.isArray(value)) {
    if (value.length > EXAMPLE_LIST_ITEMS) counter.lists += 1;
    return value.slice(0, EXAMPLE_LIST_ITEMS).map((item) => trimValue(item, counter));
  }
  if (isRecord(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, trimValue(item, counter)]));
  return value;
};

export type KindExample = { entity: Entity; text: string; trimmed: boolean };

const prepare = (kind: KindDef, entity: Entity): KindExample & { keys: number } => {
  const counter: TrimCounter = { lists: 0, texts: 0 };
  const trimmedData = trimValue(entity.data, counter);
  const data: EntityData = isRecord(trimmedData) ? trimmedData : {};
  const notes = entity.notes?.trim() ? trimValue(entity.notes, counter) : undefined;
  const text = serializeEntityFile(data, kind, typeof notes === 'string' ? notes : undefined);
  return { entity, text, trimmed: counter.lists + counter.texts > 0, keys: Object.keys(entity.data).length };
};

export const pickExample = (kind: KindDef, entities: Entity[]): KindExample | null => {
  const candidates = entities.map((entity) => prepare(kind, entity));
  const fitting = candidates.filter((candidate) => candidate.text.length <= EXAMPLE_MAX_CHARS);
  const pool = fitting.length ? fitting : candidates;
  const best = pool.reduce<(typeof candidates)[number] | null>((current, candidate) => {
    if (!current) return candidate;
    if (candidate.keys !== current.keys) return candidate.keys > current.keys ? candidate : current;
    return candidate.text.length < current.text.length ? candidate : current;
  }, null);
  return best ? { entity: best.entity, text: best.text, trimmed: best.trimmed } : null;
};
