import { EditorFieldList } from '@features/entity-editor';
import { Dialog, DialogActions, DialogError } from '@shared/components';
import { useAreaPlan } from '../hooks/use-area-plan';
import type { AreaPlanRequest } from '../model/area-plan-request';
import { AreaPlanSummary } from './area-plan-summary';
import { AreaPlanTarget } from './area-plan-target';
import '../area-plan.css';

type AreaPlanDialogProps = { title: string; request: AreaPlanRequest; onClose: () => void };

const TITLE_ID = 'bp-area-plan-title';

export const AreaPlanDialog = ({ title, request, onClose }: AreaPlanDialogProps) => {
  const form = useAreaPlan({ request, onDone: onClose });
  const plan = form.planned?.plan ?? null;
  return (
    <Dialog title={title} titleId={TITLE_ID} className="bp-area-plan" onClose={onClose} onSubmit={form.handleSubmit}>
      <p className="bp-dialog-lead">
        The area of “{request.label}” gets one {form.switchKindName}, so the concept can show or hide it in every view at once.
      </p>
      <label>
        Name
        <input required data-autofocus data-bp-field="name" value={form.name} onChange={(event) => form.setName(event.target.value)} onFocus={(event) => event.target.select()} />
      </label>
      <AreaPlanTarget concepts={form.concepts} target={form.target} name={form.name} onChange={form.updateTarget} />
      {plan && <AreaPlanSummary plan={plan} switchKindName={form.switchKindName} nested={request.nested} />}
      {plan && form.needsSwitch && (
        <fieldset className="bp-area-switch-fields">
          <legend>New {form.switchKindName}</legend>
          <EditorFieldList fields={form.fields} moreFields={form.moreFields} draft={form.draft} errors={form.errors} isAutoFocus={false} onChange={form.handleFieldChange} />
        </fieldset>
      )}
      <DialogError message={form.error ?? form.planned?.error ?? null} />
      <DialogActions submitLabel="Create" pendingLabel="Creating…" isPending={form.isPending} isDisabled={!plan} onCancel={onClose} />
    </Dialog>
  );
};
