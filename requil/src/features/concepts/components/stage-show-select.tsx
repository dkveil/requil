import type { MapPanelLabels } from '@core/views';
import type { StagePartView } from '../model/build-stage-parts';

type StageShowSelectProps = { conceptName: string; stages: StagePartView[]; shownStage: string; labels: MapPanelLabels; onChange: (stageId: string) => void };

export const StageShowSelect = ({ conceptName, stages, shownStage, labels, onChange }: StageShowSelectProps) => (
  <label className="bp-stage-show" title={labels.mapAfterHint}>
    <span>{labels.mapAfter}</span>
    <select aria-label={`${labels.mapAfter}: ${conceptName}`} value={shownStage} data-bp-chosen={shownStage ? '' : undefined} onChange={(event) => onChange(event.target.value)}>
      <option value="">{labels.allStages}</option>
      {stages.flatMap((stage) =>
        stage.id ? [
          <option key={stage.id} value={stage.id}>
            {stage.position}. {stage.name}
          </option>,
        ] : [],
      )}
    </select>
  </label>
);
