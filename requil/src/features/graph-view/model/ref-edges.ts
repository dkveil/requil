import type { Bundle, EntityData } from '@core/model';
import type { EdgeSpec, GraphNode } from './graph-model.types';
import { linkFieldsOf, refValues } from './ref-fields';

export type RefOverrides = Record<string, EntityData>;

export const REF_EDGE_CLASS = 'ref-edge';

export const nodeKey = (kind: string, id: string) => `${kind}/${id}`;

export const refEdgeKey = (kind: string, id: string, field: string, value: string) => `${kind}/${id}#${field}=${value}`;

export const nodeData = (node: GraphNode, overrides: RefOverrides): EntityData => ({ ...node.data, ...overrides[nodeKey(node.kind, node.id)] });

export const buildRefEdgeSpecs = (bundle: Bundle, nodes: GraphNode[], overrides: RefOverrides): EdgeSpec[] => {
  const byKey = new Map(nodes.map((node) => [nodeKey(node.kind, node.id), node]));
  return nodes.flatMap((node) => {
    const data = nodeData(node, overrides);
    return linkFieldsOf(bundle, node.kind).flatMap((link) =>
      refValues(data[link.field]).flatMap((value) => {
        const target = link.kinds.map((kind) => byKey.get(nodeKey(kind, value))).find(Boolean);
        if (!target || target === node) return [];
        return [
          {
            sourceId: node.domId,
            sourceRow: '',
            rowAttribute: '',
            targetId: target.domId,
            className: REF_EDGE_CLASS,
            isLayout: false,
            ref: { kind: node.kind, id: node.id, field: link.field, value, targetKind: target.kind, isList: link.isList, key: refEdgeKey(node.kind, node.id, link.field, value) },
          },
        ];
      }),
    );
  });
};
