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
  fieldLabel?: string;
  inputType?: 'text' | 'url';
  placeholder?: string;
};

const DEFAULT_FIELD_LABEL = 'Name';

export const NameDialog = ({ title, titleId, lead, initialName, submitLabel, pendingLabel, onSubmit, onClose, fieldLabel = DEFAULT_FIELD_LABEL, inputType = 'text', placeholder }: NameDialogProps) => {
  const form = useNameForm({ initialName, onSubmit, onDone: onClose });
  return (
    <Dialog title={title} titleId={titleId} onClose={onClose} onSubmit={form.handleSubmit}>
      {lead ? <p className="bp-dialog-lead">{lead}</p> : null}
      <label>
        {fieldLabel}
        <input required data-autofocus type={inputType} placeholder={placeholder} value={form.name} onChange={(event) => form.setName(event.target.value)} onFocus={(event) => event.target.select()} />
      </label>
      <DialogError message={form.error} />
      <DialogActions submitLabel={submitLabel} pendingLabel={pendingLabel} isPending={form.isPending} onCancel={onClose} />
    </Dialog>
  );
};
