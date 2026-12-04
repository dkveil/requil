import { memo, type CSSProperties } from 'react';
import { FOCUS_LABEL_GAP, type FocusLabel } from '../model/focus-labels';
import { labelText } from '../model/label-tiers';
import type { LinkNodeShape } from '../model/link-graph.types';

type LinkNodeMarkProps = {
  position: number;
  address: string;
  x: number;
  y: number;
  radius: number;
  shape: LinkNodeShape;
  color: string;
  title: string;
  tier: number | null;
  isOff?: boolean;
  isDragged?: boolean;
  isSelected?: boolean;
  isFocused?: boolean;
  label?: FocusLabel | null;
};

const HIT_EXTRA = 5;
const CONCEPT_HALO = 3.5;
const DIAMOND_SCALE = 1.45;

const ShapeOf = ({ shape, radius }: { shape: LinkNodeShape; radius: number }) => {
  if (shape === 'stage') {
    const side = radius * DIAMOND_SCALE;
    return <rect className="bp-lg-shape" x={-side / 2} y={-side / 2} width={side} height={side} rx={side * 0.18} transform="rotate(45)" />;
  }
  if (shape === 'concept') {
    return (
      <>
        <circle className="bp-lg-halo" r={radius + CONCEPT_HALO} />
        <circle className="bp-lg-shape" r={radius} />
      </>
    );
  }
  return <circle className="bp-lg-shape" r={radius} />;
};

export const LinkNodeMark = memo(({ position, address, x, y, radius, shape, color, title, tier, isOff, isDragged, isSelected, isFocused, label }: LinkNodeMarkProps) => (
  <g
    className="bp-lg-node"
    data-node={position}
    data-address={address}
    data-shape={shape}
    data-off={isOff ? '' : undefined}
    data-dragged={isDragged ? '' : undefined}
    data-selected={isSelected ? '' : undefined}
    data-focused={isFocused ? '' : undefined}
    style={{ transform: `translate(${x}px,${y}px)`, '--bp-lg-color': color } as CSSProperties}
  >
    <circle className="bp-lg-hit" r={radius + HIT_EXTRA} />
    <ShapeOf shape={shape} radius={radius} />
    {label !== null && (
      <text
        className="bp-lg-label"
        data-tier={tier ?? undefined}
        x={label?.isLeft ? -(radius + FOCUS_LABEL_GAP) : radius + FOCUS_LABEL_GAP}
        textAnchor={label?.isLeft ? 'end' : undefined}
        dy=".34em"
      >
        {label?.text ?? labelText(title)}
      </text>
    )}
  </g>
));
