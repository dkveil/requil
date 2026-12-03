import { useState, type FormEvent } from 'react';
import type { ViewDef } from '@core/model';
import { useProjectActions } from '@entities/project';
import { Dialog, DialogActions, DialogError } from '@shared/components';

type RenameViewDialogProps = { view: ViewDef; onClose: () => void };

export const RenameViewDialog = ({ view, onClose }: RenameViewDialogProps) => {
  const { renameView } = useProjectActions();
  const [name, setName] = useState(view.name);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsPending(true);
    setError(null);
    try {
      await renameView(view.id, name);
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
      setIsPending(false);
    }
  };

  return (
    <Dialog title="Rename view" titleId="bp-rename-view-title" onClose={onClose} onSubmit={handleSubmit}>
      <label>
        Name
        <input required data-autofocus value={name} onChange={(event) => setName(event.target.value)} onFocus={(event) => event.target.select()} />
      </label>
      <DialogError message={error} />
      <DialogActions submitLabel="Rename" pendingLabel="Saving…" isPending={isPending} onCancel={onClose} />
    </Dialog>
  );
};
