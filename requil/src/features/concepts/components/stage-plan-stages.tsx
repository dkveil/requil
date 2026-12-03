import type { DraftStage } from '../model/stage-plan-draft';

type StagePlanStagesProps = {
  stages: DraftStage[];
  onAdd: () => void;
  onRename: (key: string, name: string) => void;
  onMove: (key: string, offset: number) => void;
  onRemove: (key: string) => void;
};

export const StagePlanStages = ({ stages, onAdd, onRename, onMove, onRemove }: StagePlanStagesProps) => (
  <fieldset className="bp-stage-plan-stages">
    <legend>Stages in order of work</legend>
    {stages.length ? (
      <ol>
        {stages.map((stage, index) => (
          <li key={stage.key} data-bp-stage-key={stage.key}>
            <span className="bp-stage-plan-number">{index + 1}.</span>
            <input required aria-label={`Name of stage ${index + 1}`} value={stage.name} onChange={(event) => onRename(stage.key, event.target.value)} />
            <button type="button" aria-label={`Move stage ${index + 1} up`} title="Move up" disabled={index === 0} onClick={() => onMove(stage.key, -1)}>
              ↑
            </button>
            <button
              type="button"
              aria-label={`Move stage ${index + 1} down`}
              title="Move down"
              disabled={index === stages.length - 1}
              onClick={() => onMove(stage.key, 1)}
            >
              ↓
            </button>
            <button type="button" aria-label={`Remove stage ${index + 1}`} title="Remove stage" onClick={() => onRemove(stage.key)}>
              ×
            </button>
          </li>
        ))}
      </ol>
    ) : (
      <p className="bp-stage-plan-empty">No stages yet. Without stages the concept is planned as a whole.</p>
    )}
    <button type="button" className="bp-stage-plan-add" data-bp-action="add-stage" onClick={onAdd}>
      Add stage
    </button>
  </fieldset>
);
