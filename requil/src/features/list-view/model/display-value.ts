import { ALIAS_SEPARATOR, findReferenced, isRecord, isVirtualKind, kindObjectDef } from '@core/data';
import type { Bundle, EntityData, FieldDef } from '@core/model';
import { render, type TemplateSource } from '@core/template';

export type DisplayContext = { bundle: Bundle; title: TemplateSource };

const VALUE_SEPARATOR = ', ';
const BOOLEAN_LABELS = { yes: 'yes', no: 'no' } as const;

export const titleOf = (context: DisplayContext, kind: string, id: string, data: EntityData): string => {
  if (isVirtualKind(kind) && typeof data.name === 'string' && data.name) return data.name;
  const scope = { value: data, def: kindObjectDef(context.bundle, kind) };
  return render(context.title, { bundle: context.bundle, scope }) || id;
};

const refTitle = (context: DisplayContext, def: FieldDef, value: string): string => {
  const target = findReferenced(context.bundle, def, value);
  if (!target) return value;
  const label = titleOf(context, target.kind, target.id, target.data);
  return value.includes(ALIAS_SEPARATOR) ? `${value.slice(0, value.indexOf(ALIAS_SEPARATOR))}: ${label}` : label;
};

const enumLabel = (def: Extract<FieldDef, { type: 'enum' }>, value: unknown) =>
  def.values.find((item) => item.value === value)?.label ?? String(value);

const scalarText = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? BOOLEAN_LABELS.yes : BOOLEAN_LABELS.no;
  return '';
};

export const displayValue = (context: DisplayContext, def: FieldDef | undefined, value: unknown): string => {
  if (value == null) return '';
  if (Array.isArray(value)) return value.map((item) => displayValue(context, def?.type === 'list' ? def.of : undefined, item)).filter(Boolean).join(VALUE_SEPARATOR);
  if (def?.type === 'enum') return enumLabel(def, value);
  if (def?.type === 'ref' && typeof value === 'string') return refTitle(context, def, value);
  if (isRecord(value)) return Object.values(value).map((item) => scalarText(item)).filter(Boolean).join(VALUE_SEPARATOR);
  return scalarText(value);
};
