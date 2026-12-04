import type { EditorField } from './editor-fields';

export const ID_DRAFT_KEY = '(id)';

const MORE_FIELDS_THRESHOLD = 5;
const ID_LABEL = 'Id';
const ID_DESCRIPTION = 'Leave it empty to derive the id from the title.';

export const idEditorField = (placeholder: string): EditorField => ({
  key: ID_DRAFT_KEY,
  label: ID_LABEL,
  control: 'string',
  required: false,
  description: ID_DESCRIPTION,
  placeholder,
  options: [],
});

type CreateFields = { fields: EditorField[]; moreFields: EditorField[] };

export const arrangeCreateFields = (fields: EditorField[], pinned: Set<string>, idField?: EditorField): CreateFields => {
  const isPrimary = (field: EditorField) => field.required || pinned.has(field.key);
  const primary = fields.filter(isPrimary);
  const rest = fields.filter((field) => !isPrimary(field));
  const id = idField ? [idField] : [];
  if (fields.length <= MORE_FIELDS_THRESHOLD) return { fields: [...primary, ...rest, ...id], moreFields: [] };
  return { fields: primary, moreFields: [...id, ...rest] };
};
