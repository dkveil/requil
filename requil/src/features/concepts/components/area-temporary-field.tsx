import type { ConceptStage } from '@core/model';
import { fillLabel, type PlanDialogLabels } from '@core/views';
import type { AreaStageDraft } from '../model/area-stage-draft';

type AreaTemporaryFieldProps = { draft: AreaStageDraft; options: ConceptStage[]; texts: PlanDialogLabels; onChange: (patch: Partial<AreaStageDraft>) => void };

const LABEL_ID = 'bp-area-temporary-label';

export const AreaTemporaryField = ({ draft, options, texts, onChange }: AreaTemporaryFieldProps) => (
  <div className="bp-area-row">
    <span className="bp-area-label" id={LABEL_ID}>
      {texts.lifetime}
    </span>
    <div className="bp-area-control bp-area-temporary">
      <label className="bp-dialog-radio">
        <input type="checkbox" data-bp-field="temporary" checked={draft.temporary} onChange={(event) => onChange({ temporary: event.target.checked })} />
        <span>{texts.temporary}</span>
      </label>
      {draft.temporary && (
        <select aria-label={texts.removedIn} data-bp-field="until" value={options.some((stage) => stage.id === draft.until) ? draft.until : ''} onChange={(event) => onChange({ until: event.target.value })}>
          <option value="">{texts.untilOpen}</option>
          {options.map((stage) => (
            <option key={stage.id} value={stage.id}>
              {fillLabel(texts.until, { stage: stage.name })}
            </option>
          ))}
        </select>
      )}
    </div>
  </div>
);
