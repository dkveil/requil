import { useState, type FormEvent } from 'react';
import { Dialog, DialogActions, DialogError } from '@shared/components';
import { useAreaStagePlan } from '../hooks/use-area-stage-plan';
import { useAreaSwitch } from '../hooks/use-area-switch';
import type { AreaPlanRequest } from '../model/area-plan-request';
import { draftTarget, untilOptions } from '../model/area-stage-draft';
import { AreaConceptField } from './area-concept-field';
import { AreaPlanSummary } from './area-plan-summary';
import { AreaStageChoice } from './area-stage-choice';
import { AreaSwitchSection } from './area-switch-section';
import { AreaTemporaryField } from './area-temporary-field';
import '../area-plan.css';

type AreaPlanDialogProps = { title: string; request: AreaPlanRequest; onClose: () => void };

const TITLE_ID = 'bp-area-plan-title';

export const AreaPlanDialog = ({ title, request, onClose }: AreaPlanDialogProps) => {
  const stage = useAreaStagePlan({ request, onDone: onClose });
  const area = useAreaSwitch({ request, target: draftTarget(stage.draft, request.label), onDone: onClose });
  const [isSwitch, setIsSwitch] = useState(false);
  const stages = stage.concepts.find((concept) => concept.id === stage.draft.concept)?.stages ?? [];
  const plan = stage.planned?.plan ?? null;
  const isPending = stage.isPending || area.isPending;
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void (isSwitch ? area.submit() : stage.submit());
  };
  const planError = (isSwitch ? area.planned?.error : stage.planned?.error) ?? null;
  const error = (isSwitch ? area.error : stage.error) ?? planError;
  const isUnchanged = !isSwitch && !!plan && !plan.isChange;
  const removeButton = request.ownPlannedBy ? (
    <button type="button" className="bp-dialog-aside" data-bp-action="remove-plan" disabled={isPending} onClick={() => void stage.remove()}>
      Remove from the plan
    </button>
  ) : null;
  return (
    <Dialog title={title} titleId={TITLE_ID} className="bp-area-plan" onClose={onClose} onSubmit={handleSubmit}>
      <div className="bp-area-form">
        <AreaConceptField concepts={stage.concepts} draft={stage.draft} placeholder={request.label} canCreate={request.canSwitch} onChange={stage.update} />
        <AreaStageChoice stages={stages} draft={stage.draft} error={stage.stageNameError ?? undefined} onChange={stage.update} />
        {!isSwitch && <AreaTemporaryField draft={stage.draft} options={untilOptions(stage.concepts, stage.draft)} onChange={stage.update} />}
      </div>
      <AreaPlanSummary request={request} plan={isSwitch ? null : plan} />
      {request.canSwitch && <AreaSwitchSection model={area} isOpen={isSwitch} nested={request.nested} onToggle={setIsSwitch} />}
      <DialogError message={error} />
      <DialogActions
        submitLabel={isSwitch && area.needsSwitch ? `Create ${area.switchKindName}` : 'Plan'}
        pendingLabel="Saving…"
        isPending={isPending}
        isDisabled={isUnchanged || planError != null || (!isSwitch && !!stage.stageNameError)}
        aside={removeButton}
        onCancel={onClose}
      />
    </Dialog>
  );
};
