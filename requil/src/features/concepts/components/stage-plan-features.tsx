import type { PlanFeature } from '../hooks/use-stage-plan';
import type { DraftStage } from '../model/stage-plan-draft';

type StagePlanFeaturesProps = {
  features: PlanFeature[];
  stages: DraftStage[];
  onAssign: (feature: string, key: string) => void;
};

const NOT_PLANNED_LABEL = 'Not planned';

export const StagePlanFeatures = ({ features, stages, onAssign }: StagePlanFeaturesProps) => (
  <fieldset className="bp-stage-plan-features">
    <legend>Features</legend>
    <ul>
      {features.map((feature) => (
        <li key={feature.id} data-bp-feature={feature.id}>
          <span title={feature.id}>{feature.name}</span>
          <select aria-label={`Stage of ${feature.name}`} value={feature.stageKey} onChange={(event) => onAssign(feature.id, event.target.value)}>
            <option value="">{NOT_PLANNED_LABEL}</option>
            {stages.map((stage, index) => (
              <option key={stage.key} value={stage.key}>
                {index + 1}. {stage.name}
              </option>
            ))}
          </select>
        </li>
      ))}
    </ul>
  </fieldset>
);
