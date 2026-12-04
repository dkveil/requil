import type { EditorFormModel } from '../model/editor-form-model';
import type { EditorField as EditorFieldModel } from '../model/editor-fields';
import { EditorField } from './editor-field';

type EditorFormProps = {
  form: EditorFormModel;
  kindId: string;
  entityId: string;
  submitLabel: string;
  pendingLabel: string;
  onCancel: () => void;
};

const MORE_FIELDS_LABEL = 'More fields';

export const EditorForm = ({ form, kindId, entityId, submitLabel, pendingLabel, onCancel }: EditorFormProps) => {
  const renderField = (field: EditorFieldModel, position = -1) => (
    <EditorField
      key={field.key}
      field={field}
      value={form.draft[field.key] ?? ''}
      error={form.errors[field.key]}
      conflict={form.conflicts[field.key]}
      isAutoFocus={position === 0}
      onChange={(value) => form.handleChange(field.key, value)}
    />
  );
  const hasMoreErrors = form.moreFields.some((field) => !!form.errors[field.key]);
  return (
    <form
      className="bp-editor"
      data-kind={kindId}
      data-id={entityId || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSave();
      }}
    >
      {form.isChangedOnDisk && (
        <p className="bp-editor-notice" role="status">
          This entity changed on disk. Untouched fields were refreshed; your edits were kept.
        </p>
      )}
      {form.fields.map((field, position) => renderField(field, position))}
      {!!form.moreFields.length && (
        <details className="bp-editor-more" open={hasMoreErrors || undefined}>
          <summary>
            {MORE_FIELDS_LABEL} <span>{form.moreFields.length}</span>
          </summary>
          <div className="bp-editor-more-fields">{form.moreFields.map((field) => renderField(field))}</div>
        </details>
      )}
      {form.status === 'error' && (
        <p className="bp-editor-error" role="alert">
          {form.message}
        </p>
      )}
      <footer>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="bp-editor-save" disabled={form.status === 'saving'}>
          {form.status === 'saving' ? pendingLabel : submitLabel}
        </button>
      </footer>
    </form>
  );
};
