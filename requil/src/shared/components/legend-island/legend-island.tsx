import type { ReactNode, RefCallback } from 'react';
import type { DragHandleProps } from '@shared/lib/draggable-panel';
import { cn } from '@shared/lib/cn';
import './legend-island.css';

type LegendIslandProps = {
  id: string;
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  panelRef?: RefCallback<HTMLElement>;
  handleProps?: DragHandleProps;
  className?: string;
  children: ReactNode;
};

export const LegendIsland = ({ id, title, isOpen, onToggle, panelRef, handleProps, className, children }: LegendIslandProps) => (
  <aside id={id} className={cn('bp-legend-island', className ?? null)} aria-labelledby={`${id}-title`} ref={panelRef}>
    <header>
      <h2 id={`${id}-title`}>
        <button id={`${id}-toggle`} type="button" aria-expanded={isOpen} onClick={onToggle} {...handleProps}>
          {title}
        </button>
      </h2>
    </header>
    {isOpen && <div className="bp-legend-body">{children}</div>}
  </aside>
);
