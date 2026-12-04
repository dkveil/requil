import { cn } from '@shared/lib/cn';
import type { LinkShape } from '../model/route-links';
import { unbuiltProps } from '../model/plan-props';
import { outsideProps } from '../model/spotlight';
import { useTreeViewContext } from './tree-view-context';

type LinkEdgeProps = { shape: LinkShape; selected: string };

const LABEL_RADIUS_PX = 4;

export const LinkEdge = ({ shape, selected }: LinkEdgeProps) => {
  const { model, spot, marks } = useTreeViewContext();
  const { link, label } = shape;
  const condition = model.conditionOf(link.via.data);
  const isHighlighted = !!selected && (link.from.id === selected || link.to.id === selected);
  return (
    <g
      className={cn('bp-link', link.isBack && 'bp-back', !!condition && 'bp-feature', isHighlighted && 'bp-hi')}
      data-from={link.from.id}
      data-to={link.to.id}
      data-via={link.via.id}
      data-feature={condition || undefined}
      {...outsideProps(spot, link.from.id, link.to.id)}
      {...unbuiltProps(marks, link.to.id)}
    >
      <path d={shape.d} />
      <path className="bp-head" d={shape.head} />
      {label && (
        <>
          <rect x={label.rectX} y={label.rectY} width={label.width} height={label.height} rx={LABEL_RADIUS_PX} />
          <text x={label.textX} y={label.textY} textAnchor="middle">
            {label.text}
          </text>
        </>
      )}
    </g>
  );
};
