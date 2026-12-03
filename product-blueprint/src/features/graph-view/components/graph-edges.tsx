import { FEATURE_CLASS, joinClasses, prefixClasses } from '../model/graph-classes';
import type { EdgeShape } from '../model/graph-model.types';

type GraphEdgesProps = { edges: EdgeShape[]; radius: number };

export const GraphEdges = ({ edges, radius }: GraphEdgesProps) => (
  <svg id="bp-edges">
    {edges.map((edge, index) => (
      <g key={index} className={joinClasses(prefixClasses(edge.className), edge.by && FEATURE_CLASS)}>
        <path d={edge.d} />
        <circle cx={edge.cx} cy={edge.cy} r={radius} />
      </g>
    ))}
  </svg>
);
