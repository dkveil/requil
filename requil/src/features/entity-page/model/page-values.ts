import { isRecord, resolveRefTarget, type RefDef } from '@core/data';
import { formatAddress, type ProjectIndex } from '@core/index';
import type { FieldDef } from '@core/model';
import { addressTitle } from '@features/details';

export type PageLinkValue = { type: 'link'; text: string; kind: string; id: string };

export type PageValue =
  | { type: 'text'; text: string }
  | { type: 'tag'; text: string; state?: string }
  | PageLinkValue
  | { type: 'chips'; items: PageValue[] };

const BOOLEAN_LABELS = { yes: 'yes', no: 'no' } as const;

const linkTo = (index: ProjectIndex, kind: string, id: string, text?: string): PageLinkValue => ({
  type: 'link',
  text: text ?? addressTitle(index.bundle, index, formatAddress(kind, id)),
  kind,
  id,
});

const refValue = (index: ProjectIndex, def: RefDef, value: string): PageValue => {
  const target = resolveRefTarget(index.bundle, def, value);
  return target ? linkTo(index, target.entity.kind, target.entity.id) : { type: 'text', text: value };
};

const enumLabel = (def: Extract<FieldDef, { type: 'enum' }>, value: unknown) => def.values.find((item) => item.value === value)?.label ?? String(value);

const listValue = (index: ProjectIndex, def: FieldDef | undefined, value: unknown[]): PageValue | null => {
  const item = def?.type === 'list' ? def.of : def?.type === 'children' ? ({ type: 'ref', kind: def.kind } as const) : undefined;
  if (value.some(isRecord)) return { type: 'text', text: `${value.length} ${value.length === 1 ? 'item' : 'items'}` };
  const items = value.flatMap((entry) => {
    const shown = pageValue(index, item, entry);
    return shown?.type === 'text' ? [{ type: 'tag' as const, text: shown.text }] : shown ? [shown] : [];
  });
  return items.length ? { type: 'chips', items } : null;
};

export const pageValue = (index: ProjectIndex, def: FieldDef | undefined, value: unknown): PageValue | null => {
  if (value == null || value === '') return null;
  if (Array.isArray(value)) return value.length ? listValue(index, def, value) : null;
  if (def?.type === 'enum') return { type: 'tag', text: enumLabel(def, value) };
  if (def?.type === 'ref' && typeof value === 'string') return refValue(index, def, value);
  if (typeof value === 'boolean') return { type: 'tag', text: value ? BOOLEAN_LABELS.yes : BOOLEAN_LABELS.no };
  if (isRecord(value)) return { type: 'chips', items: Object.keys(value).map((key) => ({ type: 'tag', text: key })) };
  return { type: 'text', text: String(value) };
};
