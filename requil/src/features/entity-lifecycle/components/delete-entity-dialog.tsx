import { Dialog, DialogActions, DialogError } from '@shared/components';
import { useDeleteEntityDialog } from '../hooks/use-delete-entity-dialog';
import type { DeleteRequest } from '../model/lifecycle-store';

type DeleteEntityDialogProps = { request: DeleteRequest };

const TITLE_ID = 'bp-delete-entity-title';

const linkedLabel = (count: number) => (count === 1 ? 'Still linked from 1 entity. Its link will break:' : `Still linked from ${count} entities. Their links will break:`);

export const DeleteEntityDialog = ({ request }: DeleteEntityDialogProps) => {
  const { title, kindName, file, referrers, listedIn, isPending, error, close, handleSubmit } = useDeleteEntityDialog(request);
  return (
    <Dialog title={`Delete “${title}”?`} titleId={TITLE_ID} className="bp-delete-dialog" onClose={close} onSubmit={handleSubmit}>
      <p className="bp-dialog-lead">
        {kindName} <code>{file}</code> is removed from the project files.
      </p>
      {listedIn.length > 0 && (
        <p className="bp-delete-listed" data-bp-listed-in>
          It also leaves the list of {listedIn.map((name) => `“${name}”`).join(', ')}.
        </p>
      )}
      {referrers.length ? (
        <div className="bp-delete-referrers" role="note">
          <p>{linkedLabel(referrers.length)}</p>
          <ul>
            {referrers.map((referrer) => (
              <li key={referrer.address} data-address={referrer.address}>
                <i>{referrer.kindName}</i>
                <span>{referrer.title}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="bp-delete-free">Nothing links to it.</p>
      )}
      <DialogError message={error} />
      <DialogActions submitLabel={referrers.length ? 'Delete anyway' : 'Delete'} pendingLabel="Deleting…" isPending={isPending} onCancel={close} />
    </Dialog>
  );
};
