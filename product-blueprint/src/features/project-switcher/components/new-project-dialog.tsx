import { createPortal } from 'react-dom';
import { useDialogKeyboard } from '../hooks/use-dialog-keyboard';
import { useNewProjectForm } from '../hooks/use-new-project-form';
import { ProjectSourceField } from './project-source-field';

type NewProjectDialogProps = { onClose: () => void };

const MODE_OPTIONS = [
  { value: 'empty', label: 'Empty', description: 'Starter files only, no kinds, views or entities.' },
  { value: 'template', label: 'From a template', description: 'Kinds, views and sample entities from the chosen template.' },
  { value: 'copy', label: 'Copy kinds and views of another project', description: 'The same structure as the chosen project, without its entities.' },
] as const;

export const NewProjectDialog = ({ onClose }: NewProjectDialogProps) => {
  const { values, sources, isPending, error, setName, setId, setMode, setSource, handleSubmit } = useNewProjectForm({ onDone: onClose });
  const dialogRef = useDialogKeyboard(onClose);
  return createPortal(
    <div className="bp-dialog-backdrop" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <form ref={dialogRef} className="bp-dialog" role="dialog" aria-modal="true" aria-labelledby="bp-new-project-title" onSubmit={handleSubmit}>
        <header>
          <h2 id="bp-new-project-title">New project</h2>
          <button type="button" title="Close" aria-label="Close" onClick={onClose}>
            &times;
          </button>
        </header>
        <label>
          Name
          <input required autoFocus value={values.name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          Directory id
          <input required pattern="[a-z0-9][a-z0-9_\-]{0,63}" spellCheck={false} value={values.id} onChange={(event) => setId(event.target.value)} />
          <small>Lowercase letters, digits, hyphen and underscore.</small>
        </label>
        <fieldset>
          <legend>Contents</legend>
          {MODE_OPTIONS.map((option) => (
            <div key={option.value} className="bp-dialog-mode" data-checked={values.mode === option.value}>
              <label className="bp-dialog-radio">
                <input type="radio" name="mode" value={option.value} checked={values.mode === option.value} onChange={() => setMode(option.value)} />
                <span>
                  {option.label}
                  <small>{option.description}</small>
                </span>
              </label>
              {option.value !== 'empty' && values.mode === option.value && (
                <ProjectSourceField mode={option.value} value={values.source} sources={sources} onChange={setSource} />
              )}
            </div>
          ))}
        </fieldset>
        {error && (
          <p className="bp-dialog-error" role="alert">
            {error}
          </p>
        )}
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="bp-primary" disabled={isPending}>
            {isPending ? 'Creating…' : 'Create'}
          </button>
        </footer>
      </form>
    </div>,
    document.body,
  );
};
