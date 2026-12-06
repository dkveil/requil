import type { CSSProperties } from 'react';
import { cn } from '@shared/lib/cn';
import { PlanLegend } from './plan-legend';
import { TemporaryLegend } from './temporary-legend';
import { useTreeViewContext } from './tree-view-context';

export const LegendSections = () => {
  const { model, marks } = useTreeViewContext();
  const { labels } = model.config;
  return (
    <>
      {marks.isOn && !!model.bundle.concepts.length && <PlanLegend />}
      <TemporaryLegend />
      {!!model.config.variant && (
        <>
          <h3>{labels.variantsLegend}</h3>
          <div className="bp-legend">
            {model.variantLegend.map((variant) => (
              <div key={variant.value} className={cn('bp-kind-chip', `bp-k-${variant.value}`)}>
                {variant.label}
              </div>
            ))}
          </div>
        </>
      )}
      {!!model.config.group && (
        <>
          <h3>{labels.groupsLegend}</h3>
          <div className="bp-legend">
            {model.groups.map((group) => (
              <div key={group.id} className={cn('bp-app-chip', group.isOwn && 'bp-ours')} style={{ '--app': group.color } as CSSProperties}>
                {group.name}
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
};
