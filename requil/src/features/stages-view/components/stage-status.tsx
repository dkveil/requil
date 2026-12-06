import { fillLabel, type StagesLabels } from '@core/views';
import { Icon } from '@shared/components';
import type { StageDocSection } from '../model/build-stages-doc';

type StageStatusProps = { stage: StageDocSection; labels: StagesLabels };

const counted = (count: number, one: string, many: string) => fillLabel(count === 1 ? one : many, { count });

export const StageStatus = ({ stage, labels }: StageStatusProps) => {
  const isDone = stage.nodes > 0 && stage.built === stage.nodes;
  const parts = [
    ...(stage.starting.length ? [counted(stage.starting.length, labels.startsOne, labels.startsMany)] : []),
    ...(stage.ending.length ? [counted(stage.ending.length, labels.endsOne, labels.endsMany)] : []),
  ];
  return (
    <p className="bp-stage-doc-status" data-bp-done={isDone || undefined}>
      <span className="bp-stage-doc-built" title={fillLabel(labels.builtHint, { built: stage.built, total: stage.nodes })}>
        <Icon name="check" size={12} />
        {stage.nodes ? fillLabel(labels.built, { built: stage.built, total: stage.nodes }) : labels.noSteps}
      </span>
      {isDone && <span className="bp-stage-doc-done">{labels.done}</span>}
      {parts.map((part) => (
        <span key={part}>{part}</span>
      ))}
    </p>
  );
};
