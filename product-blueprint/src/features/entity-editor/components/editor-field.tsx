import type { DraftValue } from '../model/editor-draft';
import type { EditorField as EditorFieldModel } from '../model/editor-fields';

type EditorFieldProps = { field: EditorFieldModel; value: DraftValue; error?: string; conflict?: DraftValue; onChange: (value: DraftValue) => void };

const TEXT_ROWS = 3;

const conflictText = (value: DraftValue) => (typeof value === 'boolean' ? (value ? 'checked' : 'odznaczone') : value || '(puste)');
const LINES_ROWS = 4;

const FieldControl = ({ field, value, onChange }: EditorFieldProps) => {
  const text = typeof value === 'string' ? value : '';
  if (field.control === 'boolean') return <input type="checkbox" checked={value === true} onChange={(event) => onChange(event.target.checked)} />;
  if (field.control === 'readonly') return <output>{text}</output>;
  if (field.control === 'text' || field.control === 'lines') {
    return <textarea rows={field.control === 'text' ? TEXT_ROWS : LINES_ROWS} value={text} onChange={(event) => onChange(event.target.value)} />;
  }
  if (field.control === 'select') {
    const isMissing = !!text && !field.options.some((option) => option.value === text);
    return (
      <select value={text} onChange={(event) => onChange(event.target.value)}>
        <option value="">-</option>
        {isMissing && <option value={text}>{text}</option>}
        {field.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }
  return <input type={field.control === 'number' ? 'number' : 'text'} value={text} onChange={(event) => onChange(event.target.value)} />;
};

export const EditorField = ({ field, value, error, conflict, onChange }: EditorFieldProps) => (
  <label className="bp-editor-field" data-field={field.key} data-control={field.control} data-conflict={conflict != null || undefined} title={field.description}>
    <span>
      {field.label}
      {field.required && <b>*</b>}
    </span>
    <FieldControl field={field} value={value} onChange={onChange} />
    {!!error && <small>{error}</small>}
    {conflict != null && (
      <small className="bp-editor-conflict" role="status">
        On disk: “{conflictText(conflict)}”. Saving will overwrite that change.
      </small>
    )}
  </label>
);
