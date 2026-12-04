import { FEATURE_CLASS, joinClasses, prefixClasses } from '../model/graph-classes';
import type { EdgeShape } from '../model/graph-model.types';
import type { LinkDrag } from '../hooks/use-link-drag';

type GraphEdgesProps = { edges: EdgeShape[]; radius: number; selectedRef?: string | null; linkDrag?: LinkDrag | null };

const SELECTED_CLASS = 'bp-selected';

export const GraphEdges = ({ edges, radius, selectedRef, linkDrag }: GraphEdgesProps) => (
  <svg id="bp-edges">
    {edges.map((edge, index) => (
      <g key={index} className={joinClasses(prefixClasses(edge.className), edge.by && FEATURE_CLASS, !!edge.refKey && edge.refKey === selectedRef && SELECTED_CLASS)}>
        <path d={edge.d} />
        <circle cx={edge.cx} cy={edge.cy} r={radius} />
        {edge.refKey && <path className="bp-edge-hit" data-ref-edge={edge.refKey} d={edge.d} />}
      </g>
    ))}
    {linkDrag && (
      <g className="bp-link-draft">
        <path d={`M${linkDrag.from.x},${linkDrag.from.y} L${linkDrag.to.x},${linkDrag.to.y}`} />
        <circle cx={linkDrag.to.x} cy={linkDrag.to.y} r={radius} />
      </g>
    )}
  </svg>
);
