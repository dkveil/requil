import type { Bundle, Entity, KindDef } from '@core/model';
import { useEntityEditor } from '../hooks/use-entity-editor';
import type { OptionLabel } from '../model/editor-fields';
import { EditorField } from './editor-field';
import '../entity-editor.css';

type EntityEditorProps = {
  bundle: Bundle;
  kind: KindDef;
  entity: Entity;
  stateKey: string;
  optionLabel?: OptionLabel;
  onClose: () => void;
};

const idLabel: OptionLabel = (_kind, id) => id;

export const EntityEditor = ({ bundle, kind, entity, stateKey, optionLabel = idLabel, onClose }: EntityEditorProps) => {
  const { fields, draft, conflicts, isChangedOnDisk, errors, status, message, handleChange, handleSave } = useEntityEditor({ bundle, kind, entity, stateKey, optionLabel, onClose });
  return (
    <form
      className="bp-editor"
      data-kind={kind.id}
      data-id={entity.id}
      onSubmit={(event) => {
        event.preventDefault();
        void handleSave();
      }}
    >
      {isChangedOnDisk && (
        <p className="bp-editor-notice" role="status">
          This entity changed on disk. Untouched fields were refreshed; your edits were kept.
        </p>
      )}
      {fields.map((field) => (
        <EditorField
          key={field.key}
          field={field}
          value={draft[field.key] ?? ''}
          error={errors[field.key]}
          conflict={conflicts[field.key]}
          onChange={(value) => handleChange(field.key, value)}
        />
      ))}
      {status === 'error' && <p className="bp-editor-error">{message}</p>}
      <footer>
        <button type="button" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="bp-editor-save" disabled={status === 'saving'}>
          {status === 'saving' ? 'Saving…' : 'Save'}
        </button>
      </footer>
    </form>
  );
};
