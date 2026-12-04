import type { EditorFormModel } from '../model/editor-form-model';
import { EditorFieldList } from './editor-field-list';

type EditorFormProps = {
  form: EditorFormModel;
  kindId: string;
  entityId: string;
  submitLabel: string;
  pendingLabel: string;
  onCancel: () => void;
};

export const EditorForm = ({ form, kindId, entityId, submitLabel, pendingLabel, onCancel }: EditorFormProps) => (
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
    <EditorFieldList fields={form.fields} moreFields={form.moreFields} draft={form.draft} errors={form.errors} conflicts={form.conflicts} onChange={form.handleChange} />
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
