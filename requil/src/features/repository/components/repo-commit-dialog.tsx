import { Dialog, DialogActions, DialogError } from '@shared/components';
import { useCommitDialog } from '../hooks/use-commit-dialog';
import { countLabel } from '../model/repo-summary';
import { RepoChangeList } from './repo-change-list';
import '../repository.css';

type RepoCommitDialogProps = { onClose: () => void };

export const RepoCommitDialog = ({ onClose }: RepoCommitDialogProps) => {
  const dialog = useCommitDialog({ onClose });
  if (!dialog.info) return null;
  const { info } = dialog;
  return (
    <Dialog title="Commit the map" titleId="bp-repo-commit-title" className="bp-repo-dialog" onClose={onClose} onSubmit={dialog.handleSubmit}>
      <p className="bp-dialog-lead">
        {dialog.isFresh ? countLabel(info.changedTotal, 'changed file', 'changed files') : 'The changed files'} in the project directory{' '}
        {dialog.isFresh && info.changedTotal === 1 ? 'goes' : 'go'} into one commit on{' '}
        {info.branch ?? 'the current HEAD'}. Nothing outside the project directory is staged and nothing is pushed.
      </p>
      {dialog.isFresh ? info.changedTotal > 0 && <RepoChangeList info={info} /> : <p className="bp-repo-changes-loading">Reading the changes…</p>}
      <label>
        Message
        <input required data-autofocus spellCheck={false} value={dialog.message} onChange={(event) => dialog.setMessage(event.target.value)} />
      </label>
      <DialogError message={dialog.error} />
      <DialogActions submitLabel="Commit" pendingLabel="Committing…" isPending={dialog.isPending} onCancel={onClose} />
    </Dialog>
  );
};
