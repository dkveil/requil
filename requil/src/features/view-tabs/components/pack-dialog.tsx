import { describePackContents } from '@core/packs';
import { Dialog, DialogActions, DialogError } from '@shared/components';
import { usePackDialog } from '../hooks/use-pack-dialog';
import { PackPlan } from './pack-plan';

type PackDialogProps = { onClose: () => void };

export const PackDialog = ({ onClose }: PackDialogProps) => {
  const dialog = usePackDialog({ onDone: onClose });
  const hasConflicts = Boolean(dialog.plan?.conflicts.length);
  return (
    <Dialog title="Add from a pack" titleId="bp-pack-title" className="bp-pack-dialog" onClose={onClose} onSubmit={dialog.handleSubmit}>
      <p className="bp-dialog-lead">A pack adds kinds, views, card templates and sometimes a plugin to this project. A plugin is code that runs in the app.</p>
      {dialog.packs == null && !dialog.error && <p className="bp-pack-plan-loading">Loading packs…</p>}
      {dialog.packs?.length === 0 && <p className="bp-dialog-lead">There are no packs in templates/packs.</p>}
      {dialog.packs?.length ? (
        <fieldset>
          <legend>Pack</legend>
          {dialog.packs.map((pack) => (
            <div key={pack.id} className="bp-dialog-mode" data-checked={dialog.packId === pack.id} data-bp-pack={pack.id}>
              <label className="bp-dialog-radio">
                <input type="radio" name="pack" value={pack.id} checked={dialog.packId === pack.id} onChange={() => dialog.choosePack(pack.id)} />
                <span>
                  {pack.name}
                  <small>{pack.description}</small>
                  <small className="bp-pack-contents">{describePackContents(pack.contents)}</small>
                </span>
              </label>
            </div>
          ))}
        </fieldset>
      ) : null}
      {dialog.packId && (
        <div className="bp-dialog-checks">
          <label className="bp-dialog-check">
            <input type="checkbox" name="samples" checked={dialog.samples} onChange={(event) => dialog.setSamples(event.target.checked)} />
            Include sample entities
          </label>
          {(hasConflicts || dialog.skipExisting) && (
            <label className="bp-dialog-check">
              <input type="checkbox" name="skip-existing" checked={dialog.skipExisting} onChange={(event) => dialog.setSkipExisting(event.target.checked)} />
              Skip what is already in the project
            </label>
          )}
        </div>
      )}
      {dialog.packId && <PackPlan plan={dialog.plan} />}
      <DialogError message={dialog.error} />
      <DialogActions submitLabel="Add pack" pendingLabel="Adding…" isPending={dialog.isPending} isDisabled={!dialog.plan?.ready} onCancel={onClose} />
    </Dialog>
  );
};
