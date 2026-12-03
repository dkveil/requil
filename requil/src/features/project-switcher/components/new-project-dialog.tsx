import { Dialog, DialogActions, DialogError } from '@shared/components';
import { useNewProjectForm } from '../hooks/use-new-project-form';
import { ProjectSourceField } from './project-source-field';
import { RepositoryUrlField } from './repository-url-field';

type NewProjectDialogProps = { onClose: () => void };

const MODE_OPTIONS = [
  { value: 'empty', label: 'Empty', description: 'Starter files only, no kinds, views or entities.' },
  { value: 'template', label: 'From a template', description: 'Kinds, views and sample entities from the chosen template.' },
  { value: 'copy', label: 'Copy kinds and views of another project', description: 'The same structure as the chosen project, without its entities.' },
  { value: 'repository', label: 'From a repository', description: 'Clone a git repository and register every project in it.' },
] as const;

export const NewProjectDialog = ({ onClose }: NewProjectDialogProps) => {
  const { values, sources, isPending, error, setName, setId, setMode, setSource, setUrl, handleSubmit } = useNewProjectForm({ onDone: onClose });
  const isRepository = values.mode === 'repository';
  return (
    <Dialog title="New project" titleId="bp-new-project-title" onClose={onClose} onSubmit={handleSubmit}>
      {!isRepository && (
        <>
          <label>
            Name
            <input required data-autofocus value={values.name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label>
            Directory id
            <input required pattern="[a-z0-9][a-z0-9_\-]{0,63}" spellCheck={false} value={values.id} onChange={(event) => setId(event.target.value)} />
            <small>Lowercase letters, digits, hyphen and underscore.</small>
          </label>
        </>
      )}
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
            {(option.value === 'template' || option.value === 'copy') && values.mode === option.value && (
              <ProjectSourceField mode={option.value} value={values.source} sources={sources} onChange={setSource} />
            )}
            {option.value === 'repository' && isRepository && <RepositoryUrlField value={values.url} onChange={setUrl} />}
          </div>
        ))}
      </fieldset>
      <DialogError message={error} />
      <DialogActions
        submitLabel={isRepository ? 'Clone' : 'Create'}
        pendingLabel={isRepository ? 'Cloning…' : 'Creating…'}
        isPending={isPending}
        onCancel={onClose}
      />
    </Dialog>
  );
};
