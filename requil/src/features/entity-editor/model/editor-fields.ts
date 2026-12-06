import { COMMON_STATES, type Bundle, type FieldDef, type KindDef } from '@core/model';
import { entitiesOfKind, isSiblingItemRef, readPath, refKinds, refOptionValues } from '@core/data';

export type EditorOption = { value: string; label: string };

export type EditorControl = 'string' | 'text' | 'number' | 'boolean' | 'select' | 'lines' | 'readonly';

export type EditorField = {
  key: string;
  label: string;
  control: EditorControl;
  required: boolean;
  description?: string;
  placeholder?: string;
  links?: boolean;
  suggestions?: string[];
  options: EditorOption[];
};

export type OptionLabel = (kind: string, id: string, data: Record<string, unknown>) => string;

type BuildEditorFieldsParams = { bundle: Bundle; kind: KindDef; stateKey: string; optionLabel: OptionLabel };

const SCALAR_CONTROLS: Partial<Record<FieldDef['type'], EditorControl>> = {
  string: 'string',
  text: 'text',
  number: 'number',
  boolean: 'boolean',
  url: 'string',
  enum: 'select',
  ref: 'select',
};

type RefFieldDef = Extract<FieldDef, { type: 'ref' }>;

const refOptionLabel = (bundle: Bundle, def: RefFieldDef, optionLabel: OptionLabel, value: string) => {
  for (const kind of refKinds(def)) {
    const entity = entitiesOfKind(bundle, kind).find((item) => (def.by ? readPath(item.data, def.by) : item.id) === value);
    if (entity) return optionLabel(entity.kind, entity.id, entity.data);
  }
  return value;
};

const refOptions = (bundle: Bundle, def: RefFieldDef, optionLabel: OptionLabel): EditorOption[] =>
  refOptionValues(bundle, def).map((value) => ({ value, label: refOptionLabel(bundle, def, optionLabel, value) }));

const optionsFor = (bundle: Bundle, def: FieldDef, optionLabel: OptionLabel): EditorOption[] => {
  if (def.type === 'enum') return def.values.map((item) => ({ value: item.value, label: item.label ?? item.value }));
  if (def.type === 'ref') return refOptions(bundle, def, optionLabel);
  return [];
};

const isEditableRef = (def: FieldDef) => def.type !== 'ref' || !isSiblingItemRef(def);

const controlFor = (def: FieldDef): EditorControl | undefined => (def.type === 'ref' && def.separator ? 'string' : SCALAR_CONTROLS[def.type]);

const scalarField = (bundle: Bundle, key: string, def: FieldDef, optionLabel: OptionLabel): EditorField | null => {
  const control = controlFor(def);
  if (!control || !isEditableRef(def)) return null;
  const options = control === 'select' ? optionsFor(bundle, def, optionLabel) : [];
  const links = def.type === 'string' || def.type === 'text';
  return { key, label: key, control, required: !!def.required, description: def.description, links, options };
};

const stateField = (stateKey: string): EditorField => ({
  key: stateKey,
  label: stateKey,
  control: 'select',
  required: false,
  options: COMMON_STATES.map((value) => ({ value, label: value })),
});

export const buildEditorFields = ({ bundle, kind, stateKey, optionLabel }: BuildEditorFieldsParams): EditorField[] => {
  const sections = kind.sections ?? [];
  const sectionFields = new Set(sections.map((section) => section.field));
  const scalars = Object.entries(kind.fields)
    .filter(([key]) => key !== kind.idField && !sectionFields.has(key))
    .flatMap(([key, def]) => scalarField(bundle, key, def, optionLabel) ?? []);
  const state = kind.fields[stateKey] ? [] : [stateField(stateKey)];
  const described: EditorField[] = sections.map((section) => ({
    key: section.field,
    label: section.heading,
    control: section.type === 'list' ? 'lines' : 'text',
    required: false,
    links: true,
    options: [],
  }));
  return [...scalars, ...state, ...described];
};

export const isForeignRef = (field: EditorField, value: unknown) => field.control === 'select' && typeof value === 'string' && value.includes(':') && !field.options.some((option) => option.value === value);
