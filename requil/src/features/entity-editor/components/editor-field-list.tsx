import '../entity-editor.css';
import type { Draft, DraftErrors, DraftValue } from '../model/editor-draft';
import type { EditorField as EditorFieldModel } from '../model/editor-fields';
import { EditorField } from './editor-field';

type EditorFieldListProps = {
  fields: EditorFieldModel[];
  moreFields: EditorFieldModel[];
  draft: Draft;
  errors: DraftErrors;
  conflicts?: Draft;
  isAutoFocus?: boolean;
  onChange: (key: string, value: DraftValue) => void;
};

const MORE_FIELDS_LABEL = 'More fields';
const NO_CONFLICTS: Draft = {};

export const EditorFieldList = ({ fields, moreFields, draft, errors, conflicts = NO_CONFLICTS, isAutoFocus = true, onChange }: EditorFieldListProps) => {
  const renderField = (field: EditorFieldModel, position = -1) => (
    <EditorField
      key={field.key}
      field={field}
      value={draft[field.key] ?? ''}
      error={errors[field.key]}
      conflict={conflicts[field.key]}
      isAutoFocus={isAutoFocus && position === 0}
      onChange={(value) => onChange(field.key, value)}
    />
  );
  const hasMoreErrors = moreFields.some((field) => !!errors[field.key]);
  return (
    <>
      {fields.map((field, position) => renderField(field, position))}
      {!!moreFields.length && (
        <details className="bp-editor-more" open={hasMoreErrors || undefined}>
          <summary>
            {MORE_FIELDS_LABEL} <span>{moreFields.length}</span>
          </summary>
          <div className="bp-editor-more-fields">{moreFields.map((field) => renderField(field))}</div>
        </details>
      )}
    </>
  );
};
