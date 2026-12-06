import { FEATURE_CLASS, isLitFeature, joinClasses, prefixClasses } from '../model/graph-classes';
import type { EdgeShape, GraphLit } from '../model/graph-model.types';
import type { LinkDrag } from '../hooks/use-link-drag';

type GraphEdgesProps = { edges: EdgeShape[]; radius: number; lit?: GraphLit; selectedRef?: string | null; linkDrag?: LinkDrag | null };

type EdgeStage = { 'data-bp-stage-lit'?: ''; 'data-bp-stage-dim'?: '' };

const SELECTED_CLASS = 'bp-selected';

const edgeStage = (edge: EdgeShape, lit: GraphLit | undefined): EdgeStage => {
  const members = lit?.members;
  if (!lit || !members) return {};
  if (isLitFeature(lit, edge.by)) return { 'data-bp-stage-lit': '' };
  const isInside = !!edge.sourceId && !!edge.targetId && members.has(edge.sourceId) && members.has(edge.targetId);
  return isInside ? {} : { 'data-bp-stage-dim': '' };
};

export const GraphEdges = ({ edges, radius, lit, selectedRef, linkDrag }: GraphEdgesProps) => (
  <svg id="bp-edges">
    {edges.map((edge, index) => (
      <g key={index} className={joinClasses(prefixClasses(edge.className), edge.by && FEATURE_CLASS, !!edge.refKey && edge.refKey === selectedRef && SELECTED_CLASS)} {...edgeStage(edge, lit)}>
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
