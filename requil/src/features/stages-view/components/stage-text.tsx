import { useState, type KeyboardEvent } from 'react';
import { fillLabel, type StagesLabels } from '@core/views';
import { MarkdownText } from '@features/details';
import { LinkTextControl } from '@features/entity-editor';

type StageTextProps = {
  field: 'summary' | 'notes';
  value: string;
  label: string;
  addLabel: string;
  labels: StagesLabels;
  isEditing: boolean;
  isPending: boolean;
  error: string | null;
  onEdit: () => void;
  onSave: (value: string) => void;
  onCancel: () => void;
  onOpen: (kind: string, id: string) => void;
};

const NOTES_ROWS = 10;
const SUMMARY_ROWS = 1;

type StageTextEditorProps = Pick<StageTextProps, 'field' | 'value' | 'label' | 'labels' | 'isPending' | 'error' | 'onSave' | 'onCancel'>;

const StageTextEditor = ({ field, value, label, labels, isPending, error, onSave, onCancel }: StageTextEditorProps) => {
  const [draft, setDraft] = useState(value);
  const isNotes = field === 'notes';
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onCancel();
    }
    if (event.key === 'Enter' && (!isNotes || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onSave(draft);
    }
  };
  return (
    <div className="bp-stage-doc-editor" data-bp-editing={field} onKeyDown={handleKeyDown}>
      <label>
        <span>{label}</span>
        <LinkTextControl isMultiline={isNotes} rows={isNotes ? NOTES_ROWS : SUMMARY_ROWS} value={draft} hasLinks={isNotes} isAutoFocus onChange={setDraft} />
      </label>
      {isNotes && <small>{labels.notesHint}</small>}
      {error && (
        <p className="bp-stage-doc-error" role="alert">
          {error}
        </p>
      )}
      <div className="bp-stage-doc-editor-actions">
        <button type="button" onClick={onCancel}>
          {labels.cancel}
        </button>
        <button type="button" className="bp-primary" data-bp-action={`save-${field}`} disabled={isPending} onClick={() => onSave(draft)}>
          {isPending ? labels.saving : labels.save}
        </button>
      </div>
    </div>
  );
};

export const StageText = ({ field, value, label, addLabel, labels, isEditing, isPending, error, onEdit, onSave, onCancel, onOpen }: StageTextProps) => {
  if (isEditing) return <StageTextEditor field={field} value={value} label={label} labels={labels} isPending={isPending} error={error} onSave={onSave} onCancel={onCancel} />;
  if (!value) {
    return (
      <button type="button" className="bp-stage-doc-add" data-bp-action={`edit-${field}`} onClick={onEdit}>
        {addLabel}
      </button>
    );
  }
  return (
    <div className={field === 'notes' ? 'bp-stage-doc-notes' : 'bp-stage-doc-summary'} data-bp-text={field}>
      {field === 'notes' ? <MarkdownText text={value} className="bp-page-prose" onOpen={onOpen} /> : <p>{value}</p>}
      <button type="button" className="bp-stage-doc-edit" data-bp-action={`edit-${field}`} aria-label={fillLabel(labels.editLabel, { field: label.toLowerCase() })} onClick={onEdit}>
        {labels.edit}
      </button>
    </div>
  );
};
