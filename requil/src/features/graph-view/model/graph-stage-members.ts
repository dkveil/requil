import { createMemberReader, type StageHighlight } from '@core/concepts';
import type { Bundle } from '@core/model';
import type { GraphNode } from './graph-model.types';

const itemOrigins = (node: GraphNode) => Object.values(node.lists).flatMap((items) => items.flatMap((item) => [item.by, item.removedBy]));

export const graphStageMembers = (bundle: Bundle, nodes: GraphNode[], highlight: StageHighlight, colorOf: (conceptId: string) => string): ReadonlyMap<string, string> => {
  const memberOf = createMemberReader(bundle, highlight);
  return new Map(
    nodes.flatMap((node): [string, string][] => {
      const conceptId = memberOf({ data: node.data, features: [node.addedBy, ...itemOrigins(node)] });
      return conceptId ? [[node.domId, colorOf(conceptId)]] : [];
    }),
  );
};
