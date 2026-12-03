import { useProjectActions, useRepoInfo } from '@entities/project';
import { Dialog, DialogActions, DialogError } from '@shared/components';
import { useRepoActionForm } from '../hooks/use-repo-action-form';
import { countLabel } from '../model/repo-summary';
import '../repository.css';

type RepoPushDialogProps = { onClose: () => void };

export const RepoPushDialog = ({ onClose }: RepoPushDialogProps) => {
  const info = useRepoInfo();
  const { pushRepo } = useProjectActions();
  const form = useRepoActionForm({ run: pushRepo, onDone: onClose });
  if (!info) return null;
  return (
    <Dialog title="Push to the remote" titleId="bp-repo-push-title" className="bp-repo-dialog" onClose={onClose} onSubmit={form.handleSubmit}>
      <p className="bp-dialog-lead">
        {countLabel(info.ahead, 'commit', 'commits')} on {info.branch ?? 'the current HEAD'} {info.ahead === 1 ? 'goes' : 'go'} to {info.upstream ?? 'the remote'}
        {info.remoteUrl ? ` (${info.remoteUrl})` : ''}. Every local commit of the branch goes out, not only the map commits.
      </p>
      <DialogError message={form.error} />
      <DialogActions submitLabel="Push" pendingLabel="Pushing…" isPending={form.isPending} onCancel={onClose} />
    </Dialog>
  );
};
