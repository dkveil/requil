import type { CSSProperties } from 'react';
import { useFloatingPanel } from '@features/floating-panels';
import { Icon, LegendIsland } from '@shared/components';
import type { LinkGroup } from '../model/link-graph.types';

type LinksLegendProps = {
  title: string;
  groups: LinkGroup[];
  hidden: string[];
  isOpen: boolean;
  onToggleOpen: () => void;
  onToggleGroup: (key: string) => void;
};

const LEGEND_PANEL_ID = 'links-legend';
const LEGEND_ID = 'bp-links-legend';

export const LinksLegend = ({ title, groups, hidden, isOpen, onToggleOpen, onToggleGroup }: LinksLegendProps) => {
  const { panelRef, handleProps } = useFloatingPanel(LEGEND_PANEL_ID);
  return (
    <LegendIsland id={LEGEND_ID} className="bp-lg-legend-island" title={title} isOpen={isOpen} onToggle={onToggleOpen} panelRef={panelRef} handleProps={handleProps}>
      <ul className="bp-lg-legend">
        {groups.map((group) => {
          const isHidden = hidden.includes(group.key);
          return (
            <li key={group.key}>
              <button
                type="button"
                className="bp-lg-legend-row"
                data-group={group.key}
                data-hidden={isHidden ? '' : undefined}
                aria-pressed={!isHidden}
                title={isHidden ? `Show ${group.label}` : `Hide ${group.label}`}
                onClick={() => onToggleGroup(group.key)}
              >
                <span className="bp-lg-swatch" data-shape={group.shape} style={{ '--bp-lg-color': group.color } as CSSProperties} />
                <span className="bp-lg-legend-name">{group.label}</span>
                <span className="bp-lg-legend-count">{group.count}</span>
                <Icon name={isHidden ? 'eye-off' : 'eye'} />
              </button>
            </li>
          );
        })}
      </ul>
    </LegendIsland>
  );
};
