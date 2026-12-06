import { Icon } from '@shared/components';
import type { StageDocSection } from '../model/build-stages-doc';

type StageStatusProps = { stage: StageDocSection };

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export const StageStatus = ({ stage }: StageStatusProps) => {
  const isDone = stage.nodes > 0 && stage.built === stage.nodes;
  const parts = [
    ...(stage.starting.length ? [`${plural(stage.starting.length, 'temporary area starts', 'temporary areas start')} here`] : []),
    ...(stage.ending.length ? [`${plural(stage.ending.length, 'temporary area ends', 'temporary areas end')} here`] : []),
  ];
  return (
    <p className="bp-stage-doc-status" data-bp-done={isDone || undefined}>
      <span className="bp-stage-doc-built" title={`${stage.built} of ${stage.nodes} planned steps built across the tree views`}>
        <Icon name="check" size={12} />
        {stage.nodes ? `${stage.built}/${stage.nodes} built` : 'No steps planned in a tree yet'}
      </span>
      {isDone && <span className="bp-stage-doc-done">Done</span>}
      {parts.map((part) => (
        <span key={part}>{part}</span>
      ))}
    </p>
  );
};
