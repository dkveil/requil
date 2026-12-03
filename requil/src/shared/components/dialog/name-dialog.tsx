import { Dialog } from './dialog';
import { DialogActions } from './dialog-actions';
import { DialogError } from './dialog-error';
import { useNameForm } from './use-name-form';

type NameDialogProps = {
  title: string;
  titleId: string;
  lead?: string;
  initialName: string;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (name: string) => Promise<unknown>;
  onClose: () => void;
};

export const NameDialog = ({ title, titleId, lead, initialName, submitLabel, pendingLabel, onSubmit, onClose }: NameDialogProps) => {
  const form = useNameForm({ initialName, onSubmit, onDone: onClose });
  return (
    <Dialog title={title} titleId={titleId} onClose={onClose} onSubmit={form.handleSubmit}>
      {lead ? <p className="bp-dialog-lead">{lead}</p> : null}
      <label>
        Name
        <input required data-autofocus value={form.name} onChange={(event) => form.setName(event.target.value)} onFocus={(event) => event.target.select()} />
      </label>
      <DialogError message={form.error} />
      <DialogActions submitLabel={submitLabel} pendingLabel={pendingLabel} isPending={form.isPending} onCancel={onClose} />
    </Dialog>
  );
};
