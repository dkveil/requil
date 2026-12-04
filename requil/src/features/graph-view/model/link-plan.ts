import type { Bundle, EntityData, EntityPatch } from '@core/model';
import { linkFieldsFor, refValues, type LinkField } from './ref-fields';

export type LinkEnd = { kind: string; id: string; title: string; data: EntityData; isReadOnly: boolean };

export type LinkWrite = { field: LinkField; patch: EntityPatch; override: EntityData };

export type LinkPlan =
  | { type: 'refused'; message: string }
  | { type: 'choose'; fields: LinkField[] }
  | ({ type: 'write' } & LinkWrite)
  | ({ type: 'replace'; current: string } & LinkWrite);

const kindName = (bundle: Bundle, kind: string) => bundle.kinds[kind]?.name ?? kind;

const writeOf = (field: LinkField, data: EntityData, targetId: string): LinkPlan => {
  const current = refValues(data[field.field]);
  if (current.includes(targetId)) return { type: 'refused', message: `${field.label} already points to this card.` };
  const value = field.isList ? [...current, targetId] : targetId;
  const write = { field, patch: { set: { [field.field]: value } }, override: { [field.field]: value } };
  const [existing] = current;
  return !field.isList && existing ? { type: 'replace', current: existing, ...write } : { type: 'write', ...write };
};

export const planLink = (bundle: Bundle, source: LinkEnd, target: LinkEnd, chosen?: LinkField): LinkPlan => {
  if (source.kind === target.kind && source.id === target.id) return { type: 'refused', message: 'A card cannot point to itself.' };
  if (source.isReadOnly) return { type: 'refused', message: `“${source.title}” comes from a feature or another project and cannot be changed here.` };
  if (target.isReadOnly) return { type: 'refused', message: `“${target.title}” comes from a feature or another project and cannot be linked here.` };
  if (chosen) return writeOf(chosen, source.data, target.id);
  const fields = linkFieldsFor(bundle, source.kind, target.kind);
  const [only] = fields;
  if (!only) return { type: 'refused', message: `No reference field of ${kindName(bundle, source.kind)} accepts a ${kindName(bundle, target.kind)}.` };
  return fields.length === 1 ? writeOf(only, source.data, target.id) : { type: 'choose', fields };
};

export const unlinkPatch = (data: EntityData, field: string, value: string, isList: boolean): { patch: EntityPatch; override: EntityData } => {
  if (!isList) return { patch: { unset: [field] }, override: { [field]: undefined } };
  const rest = refValues(data[field]).filter((item) => item !== value);
  return rest.length ? { patch: { set: { [field]: rest } }, override: { [field]: rest } } : { patch: { unset: [field] }, override: { [field]: undefined } };
};
