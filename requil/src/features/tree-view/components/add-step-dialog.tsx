import { EditorFieldList } from '@features/entity-editor';
import { Dialog, DialogActions, DialogError } from '@shared/components';
import { useAddStep } from '../hooks/use-add-step';
import type { StepPlace } from '../model/step-places';
import { useTreeViewContext } from './tree-view-context';
import '../tree-dialogs.css';

type AddStepDialogProps = { place: StepPlace; title: string; onCreated: (kind: string, id: string) => void; onClose: () => void };

const TITLE_ID = 'bp-add-step-title';
const NO_MORE_FIELDS: never[] = [];

export const AddStepDialog = ({ place, title, onCreated, onClose }: AddStepDialogProps) => {
  const { model } = useTreeViewContext();
  const form = useAddStep({ model, place, onCreated });
  const texts = model.config.labels.stepDialog;
  return (
    <Dialog title={title} titleId={TITLE_ID} className="bp-add-step" onClose={onClose} onSubmit={form.handleSubmit}>
      {place.kinds.length > 1 && (
        <label className="bp-editor-field">
          <span>{texts.kind}</span>
          <select data-bp-field="kind" value={form.kind} onChange={(event) => form.setKind(event.target.value)}>
            {place.kinds.map((kind) => (
              <option key={kind} value={kind}>
                {model.bundle.kinds[kind]?.name ?? kind}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="bp-editor">
        <EditorFieldList key={form.kind} fields={form.fields} moreFields={NO_MORE_FIELDS} draft={form.draft} errors={form.errors} onChange={form.handleChange} />
      </div>
      <DialogError message={form.error} />
      <DialogActions submitLabel={texts.submit} pendingLabel={texts.pending} cancelLabel={texts.cancel} isPending={form.isPending} onCancel={onClose} />
    </Dialog>
  );
};
