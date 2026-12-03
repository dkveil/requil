import type { MouseEvent, ReactNode } from 'react';

type FeatureListProps = { onHover: (id: string | null) => void; children: ReactNode };

const hoveredId = (event: MouseEvent<HTMLElement>): string | null => {
  const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-feature]') : null;
  return target?.dataset.feature ?? null;
};

export const FeatureList = ({ onHover, children }: FeatureListProps) => (
  <div id="bp-feature-list" onMouseOver={(event) => onHover(hoveredId(event))} onMouseLeave={() => onHover(null)}>
    {children}
  </div>
);
