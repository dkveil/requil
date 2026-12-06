import type { ConceptDef } from '@core/model';
import { Dialog, DialogActions, DialogError } from '@shared/components';
import { useMapLabels } from '../hooks/use-map-labels';
import { useStagePlan } from '../hooks/use-stage-plan';
import { AddStagesTab } from './add-stages-tab';
import { StagePlanFeatures } from './stage-plan-features';
import { StagePlanStages } from './stage-plan-stages';
import '../concepts.css';

type StagePlanDialogProps = { concept: ConceptDef; onClose: () => void };

const LEAD = 'Divide the concept into stages. The order of the stages is the order of work, and each feature goes into at most one stage.';

export const StagePlanDialog = ({ concept, onClose }: StagePlanDialogProps) => {
  const plan = useStagePlan({ concept, onDone: onClose });
  const labels = useMapLabels();
  return (
    <Dialog title={`Plan stages: ${concept.name}`} titleId="bp-plan-stages-title" className="bp-stage-plan" onClose={onClose} onSubmit={plan.handleSubmit}>
      <p className="bp-dialog-lead">{LEAD}</p>
      <StagePlanStages stages={plan.stages} onAdd={plan.handleAdd} onRename={plan.handleRename} onMove={plan.handleMove} onRemove={plan.handleRemove} />
      <StagePlanFeatures features={plan.features} stages={plan.stages} notPlannedLabel={labels.notPlanned} onAssign={plan.handleAssign} />
      <ul className="bp-stage-plan-findings" aria-live="polite">
        {plan.findings.map((finding) => (
          <li key={`${finding.code}:${finding.message}`} className={`bp-finding-${finding.level}`} data-bp-code={finding.code}>
            {finding.message}
          </li>
        ))}
      </ul>
      <DialogError message={plan.error} />
      <DialogActions submitLabel="Save stages" pendingLabel="Saving…" isPending={plan.isPending} isDisabled={plan.hasErrors} aside={<AddStagesTab className="bp-dialog-aside" />} onCancel={onClose} />
    </Dialog>
  );
};
