import type { ReactNode } from 'react';
import type { ConceptStage } from '@core/model';
import type { PlanDialogLabels } from '@core/views';
import { NEW_STAGE, NO_STAGE, type AreaStageDraft } from '../model/area-stage-draft';

type AreaStageChoiceProps = {
  stages: ConceptStage[];
  draft: AreaStageDraft;
  error?: string;
  texts: PlanDialogLabels;
  onChange: (patch: Partial<AreaStageDraft>) => void;
};

const LABEL_ID = 'bp-area-stage-label';
const GROUP_NAME = 'bp-area-stage';

type StageOptionProps = { value: string; draft: AreaStageDraft; onChange: AreaStageChoiceProps['onChange']; children: ReactNode };

const StageOption = ({ value, draft, onChange, children }: StageOptionProps) => {
  const isChecked = draft.stage === value;
  return (
    <label className="bp-dialog-radio" data-bp-stage-option={value}>
      <input type="radio" name={GROUP_NAME} value={value} checked={isChecked} data-autofocus={isChecked || undefined} onChange={() => onChange({ stage: value })} />
      {children}
    </label>
  );
};

export const AreaStageChoice = ({ stages, draft, error, texts, onChange }: AreaStageChoiceProps) => (
  <div className="bp-area-row">
    <span className="bp-area-label" id={LABEL_ID}>
      {texts.stage}
    </span>
    <div className="bp-area-control bp-area-stages" role="radiogroup" aria-labelledby={LABEL_ID}>
      {stages.map((stage, position) => (
        <StageOption key={stage.id} value={stage.id} draft={draft} onChange={onChange}>
          <span>
            <b>{position + 1}.</b> {stage.name}
          </span>
        </StageOption>
      ))}
      <StageOption value={NO_STAGE} draft={draft} onChange={onChange}>
        <span>{texts.noStage}</span>
      </StageOption>
      <div className="bp-area-new-stage">
        <StageOption value={NEW_STAGE} draft={draft} onChange={onChange}>
          <span>{texts.newStage}</span>
        </StageOption>
        <input
          aria-label={texts.newStageName}
          data-bp-field="stage-name"
          aria-invalid={!!error || undefined}
          value={draft.stageName}
          onFocus={() => onChange({ stage: NEW_STAGE })}
          onChange={(event) => onChange({ stage: NEW_STAGE, stageName: event.target.value })}
        />
      </div>
      {!!error && <small className="bp-area-field-error">{error}</small>}
    </div>
  </div>
);
