import { Dialog, DialogActions, DialogError } from '@shared/components';
import { useNewViewForm } from '../hooks/use-new-view-form';
import type { ViewTypeOption } from '../model/view-type-options';
import { TabGroupField } from './tab-group-field';

type NewViewDialogProps = { option: ViewTypeOption; onClose: () => void };

export const NewViewDialog = ({ option, onClose }: NewViewDialogProps) => {
  const form = useNewViewForm({ option, onDone: onClose });
  return (
    <Dialog title={`New view: ${option.label}`} titleId="bp-new-view-title" onClose={onClose} onSubmit={form.handleSubmit}>
      <p className="bp-dialog-lead">{option.description}</p>
      <label>
        Name
        <input required data-autofocus value={form.name} onChange={(event) => form.setName(event.target.value)} />
      </label>
      {option.needs === 'kinds' && (
        <fieldset>
          <legend>Kinds shown in this view</legend>
          <div className="bp-dialog-checks">
            {form.kinds.map((kind) => (
              <label key={kind.id} className="bp-dialog-check">
                <input type="checkbox" checked={form.kindIds.includes(kind.id)} onChange={() => form.toggleKind(kind.id)} />
                {kind.plural ?? kind.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {option.needs === 'kind' && (
        <label>
          Kind on the board
          <select value={form.kindIds[0] ?? ''} onChange={(event) => form.selectKind(event.target.value)}>
            {form.kinds.map((kind) => (
              <option key={kind.id} value={kind.id}>
                {kind.plural ?? kind.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {option.needs === 'source' && (
        <label>
          Source entity
          <select value={form.source} onChange={(event) => form.setSource(event.target.value)}>
            {form.sources.map((source) => (
              <option key={source.value} value={source.value}>
                {source.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <TabGroupField value={form.tabGroup} groups={form.groups} onChange={form.setTabGroup} />
      <DialogError message={form.error} />
      <DialogActions submitLabel="Create view" pendingLabel="Creating…" isPending={form.isPending} onCancel={onClose} />
    </Dialog>
  );
};
