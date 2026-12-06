import '../concepts.css';
import { useLitStages, useProjectActions } from '@entities/project';
import { Icon } from '@shared/components';
import { cn } from '@shared/lib/cn';

type StageLightButtonProps = { address: string; name: string; label: string; showsText?: boolean; className?: string };

export const StageLightButton = ({ address, name, label, showsText = false, className }: StageLightButtonProps) => {
  const isLit = useLitStages().includes(address);
  const { toggleLitStage } = useProjectActions();
  return (
    <button
      type="button"
      className={cn('bp-stage-light', className ?? null)}
      data-bp-action="highlight-stage"
      data-bp-address={address}
      aria-pressed={isLit}
      aria-label={showsText ? undefined : `${label}: ${name}`}
      title={label}
      onClick={() => toggleLitStage(address)}
    >
      <Icon name="highlight" size={showsText ? 13 : 14} />
      {showsText ? <span>{label}</span> : null}
    </button>
  );
};
