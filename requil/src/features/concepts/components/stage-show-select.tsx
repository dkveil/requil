import type { StagePartView } from '../model/build-stage-parts';

type StageShowSelectProps = { conceptName: string; stages: StagePartView[]; shownStage: string; onChange: (stageId: string) => void };

const ALL_LABEL = 'All';

export const StageShowSelect = ({ conceptName, stages, shownStage, onChange }: StageShowSelectProps) => (
  <label className="bp-stage-show">
    <span>Map after</span>
    <select aria-label={`Show the map after a stage of ${conceptName}`} value={shownStage} onChange={(event) => onChange(event.target.value)}>
      <option value="">{ALL_LABEL}</option>
      {stages.flatMap((stage) =>
        stage.id ? [
          <option key={stage.id} value={stage.id}>
            Stage {stage.position}: {stage.name}
          </option>,
        ] : [],
      )}
    </select>
  </label>
);
