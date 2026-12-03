import { defAtPath, kindObjectDef, readText } from '@core/data';
import type { Bundle } from '@core/model';
import type { SwitchEngine, SwitchState } from '@core/switches';
import type { GraphEdgeConfig, GraphViewConfig } from '@core/views';
import { nodeConfigOf, nodeDomId, nodeItems } from './build-graph-nodes';
import type { EdgeSpec, GraphItem, GraphNode } from './graph-model.types';

type BuildEdgeSpecsParams = {
  config: GraphViewConfig;
  bundle: Bundle;
  engine: SwitchEngine;
  switchState: SwitchState;
  nodes: GraphNode[];
};

type Endpoint = { field?: string; kind?: string };

const referencedKind = (bundle: Bundle, edge: GraphEdgeConfig, field: string): string => {
  const def = defAtPath(kindObjectDef(bundle, edge.kind), `${edge.list}.${field}`);
  return def?.type === 'ref' && def.kind ? def.kind : edge.kind;
};

const resolveEndpoint = (params: BuildEdgeSpecsParams, edge: GraphEdgeConfig, node: GraphNode, item: GraphItem, endpoint: Endpoint) => {
  if (!endpoint.field) return node.domId;
  const id = readText(item.value, endpoint.field);
  if (!id) return '';
  const kind = endpoint.kind ?? referencedKind(params.bundle, edge, endpoint.field);
  const nodeConfig = nodeConfigOf(params.config, kind);
  return nodeConfig ? nodeDomId(nodeConfig, id) : id;
};

const rowAttributeOf = (node: GraphNode | undefined) =>
  node?.config.card.type === 'record' ? node.config.card.rows.keyAttribute : '';

const edgeSpecsOf = (params: BuildEdgeSpecsParams, edge: GraphEdgeConfig, byDomId: Map<string, GraphNode>): EdgeSpec[] =>
  params.nodes
    .filter((node) => node.kind === edge.kind)
    .flatMap((node) =>
      nodeItems(params.engine, params.switchState, node, edge.list).flatMap((item) => {
        const sourceId = resolveEndpoint(params, edge, node, item, { field: edge.source, kind: edge.sourceKind });
        const targetId = resolveEndpoint(params, edge, node, item, { field: edge.target, kind: edge.targetKind });
        if (!byDomId.has(sourceId) || !byDomId.has(targetId)) return [];
        return [
          {
            sourceId,
            sourceRow: edge.sourceRow ? readText(item.value, edge.sourceRow) : '',
            rowAttribute: rowAttributeOf(byDomId.get(sourceId)),
            targetId,
            className: edge.className,
            by: item.by,
            removedBy: item.removedBy,
            isLayout: edge.layout,
          },
        ];
      }),
    );

export const buildEdgeSpecs = (params: BuildEdgeSpecsParams): EdgeSpec[] => {
  const byDomId = new Map(params.nodes.map((node) => [node.domId, node]));
  return params.config.edges.flatMap((edge) => edgeSpecsOf(params, edge, byDomId));
};
