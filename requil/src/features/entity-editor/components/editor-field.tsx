import type { DraftValue } from '../model/editor-draft';
import type { EditorField as EditorFieldModel } from '../model/editor-fields';
import { LinkTextControl } from './link-text-control';

type EditorFieldProps = { field: EditorFieldModel; value: DraftValue; error?: string; conflict?: DraftValue; isAutoFocus?: boolean; onChange: (value: DraftValue) => void };

const TEXT_ROWS = 3;
const LINES_ROWS = 4;

const conflictText = (value: DraftValue) => (typeof value === 'boolean' ? (value ? 'checked' : 'unchecked') : value || '(empty)');

const FieldControl = ({ field, value, isAutoFocus, onChange }: EditorFieldProps) => {
  const text = typeof value === 'string' ? value : '';
  const focusMark = isAutoFocus ? { 'data-autofocus': true } : {};
  if (field.control === 'boolean') return <input {...focusMark} type="checkbox" checked={value === true} onChange={(event) => onChange(event.target.checked)} />;
  if (field.control === 'readonly') return <output>{text}</output>;
  if (field.control === 'text' || field.control === 'lines' || field.control === 'string') {
    return (
      <LinkTextControl
        isMultiline={field.control !== 'string'}
        rows={field.control === 'text' ? TEXT_ROWS : LINES_ROWS}
        value={text}
        placeholder={field.placeholder}
        hasLinks={!!field.links && !field.suggestions?.length}
        suggestions={field.suggestions}
        isAutoFocus={isAutoFocus}
        onChange={onChange}
      />
    );
  }
  if (field.control === 'select') {
    const isMissing = !!text && !field.options.some((option) => option.value === text);
    return (
      <select {...focusMark} value={text} onChange={(event) => onChange(event.target.value)}>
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
  return <input {...focusMark} type="number" value={text} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} />;
};

export const EditorField = ({ field, value, error, conflict, isAutoFocus, onChange }: EditorFieldProps) => (
  <label className="bp-editor-field" data-field={field.key} data-control={field.control} data-conflict={conflict != null || undefined} title={field.description}>
    <span>
      {field.label}
      {field.required && <b>*</b>}
    </span>
    <FieldControl field={field} value={value} isAutoFocus={isAutoFocus} onChange={onChange} />
    {!!error && <small>{error}</small>}
    {conflict != null && (
      <small className="bp-editor-conflict" role="status">
        On disk: “{conflictText(conflict)}”. Saving will overwrite that change.
      </small>
    )}
  </label>
);
