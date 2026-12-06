import { readPath } from '@core/data';
import type { Bundle, EntityData, KindDef } from '@core/model';
import type { LoadedSwitchesConfig } from '@core/switches';
import { buildEditorFields, type Draft, type EditorField, type OptionLabel } from '@features/entity-editor';

type SwitchFieldsParams = { bundle: Bundle; config: NonNullable<LoadedSwitchesConfig['config']>; kind: KindDef; optionLabel: OptionLabel };

export type SwitchFields = { all: EditorField[]; required: EditorField[]; optional: EditorField[] };

const STATE_KEY = 'state';
const MAX_SUGGESTIONS = 40;

const valuesOf = (bundle: Bundle, kind: string, key: string) => {
  const values = (bundle.entities[kind] ?? []).map((entity) => readPath(entity.data, key)).filter((value): value is string => typeof value === 'string' && !!value.trim());
  return [...new Set(values)].sort((left, right) => left.localeCompare(right)).slice(0, MAX_SUGGESTIONS);
};

const withSuggestions = (bundle: Bundle, kind: string, field: EditorField): EditorField => {
  if (field.control !== 'string') return field;
  const suggestions = valuesOf(bundle, kind, field.key);
  return suggestions.length ? { ...field, suggestions } : field;
};

export const switchEditorFields = ({ bundle, config, kind, optionLabel }: SwitchFieldsParams): SwitchFields => {
  const skipped = new Set([config.fields.name, config.fields.default, STATE_KEY]);
  const all = buildEditorFields({ bundle, kind, stateKey: STATE_KEY, optionLabel })
    .filter((field) => !skipped.has(field.key))
    .map((field) => withSuggestions(bundle, kind.id, field));
  return { all, required: all.filter((field) => field.required), optional: all.filter((field) => !field.required) };
};

export const switchFieldDraft = (fields: EditorField[], label: string): Draft =>
  Object.fromEntries(fields.filter((field) => field.required && field.control === 'text').map((field) => [field.key, label]));

export const requiredEmptyObjects = (kind: KindDef, data: EntityData): EntityData =>
  Object.fromEntries(Object.entries(kind.fields).filter(([key, def]) => def.type === 'object' && def.required && data[key] == null).map(([key]) => [key, {}]));
