import type { Bundle } from '@core/model';

import { baseAddress } from './address';
import { buildTree } from './build-tree';
import { nodeEdges } from './collect-edges';
import { nodeLinks } from './collect-links';
import { buildMentionTerms, nodeMentions } from './collect-mentions';
import { collectNodes } from './collect-nodes';
import { type ConditionResolver, createConditionResolver, formatCondition } from './conditions';
import { buildImpactRows } from './impact-rows';
import { resolveIndexSettings } from './index-settings';
import type { IndexEdge, IndexEmbedding, IndexEntity, IndexNode, IndexSettings, ProjectIndex } from './index.types';
import { mergeEdges } from './merge-edges';
import { createNodeRegistry, type NodeRegistry } from './node-registry';
import { summarizeNode } from './summaries';
import { virtualEdges } from './virtual-nodes';

const STATE_KEY = 'state';

const groupEdges = (edges: IndexEdge[], keyOf: (edge: IndexEdge) => string) => {
  const grouped = new Map<string, IndexEdge[]>();
  for (const edge of edges) {
    const key = keyOf(edge);
    const list = grouped.get(key) ?? [];
    list.push(edge);
    grouped.set(key, list);
  }
  return grouped;
};

const embeddingsOf = (bundle: Bundle, nodes: IndexNode[], conditions: ConditionResolver): IndexEmbedding[] =>
  nodes.flatMap((node) =>
    node.owner
      ? [{ owner: node.owner, path: node.ownerPath ?? '', file: node.file, condition: formatCondition(conditions.ofNode(node)), summary: summarizeNode(bundle, node) }]
      : [],
  );

const toEntity = (registry: NodeRegistry, node: IndexNode, conditions: ConditionResolver): IndexEntity => {
  const state = node.data[STATE_KEY];
  const embeddings = embeddingsOf(registry.bundle, registry.nodesByAddress.get(node.address) ?? [node], conditions);
  return {
    address: node.address,
    kind: node.kind,
    id: node.id,
    summary: summarizeNode(registry.bundle, node),
    state: typeof state === 'string' ? state : '',
    condition: formatCondition(conditions.fullOfAddress(node.address)),
    file: node.file,
    ...(node.owner ? { owner: node.owner } : {}),
    ...(embeddings.length ? { embeddings } : {}),
  };
};

export const buildProjectIndex = (bundle: Bundle, settings: IndexSettings = resolveIndexSettings(bundle)): ProjectIndex => {
  const nodes = collectNodes(bundle);
  const registry = createNodeRegistry(bundle, nodes);
  const links = nodes.map((node) => nodeLinks(registry, node));
  const terms = settings.mentions ? buildMentionTerms(nodes, settings.mentions) : null;
  const rawEdges = [
    ...nodes.flatMap((node) => nodeEdges(registry, node)),
    ...nodes.flatMap((node) => virtualEdges(registry, node)),
    ...links.flatMap((item) => item.edges),
    ...(terms ? nodes.flatMap((node) => nodeMentions(registry, terms, node)) : []),
  ];
  const tree = buildTree(registry, nodes, rawEdges);
  const treeByAddress = new Map(tree.map((row) => [row.address, row]));
  const conditions = createConditionResolver(registry, treeByAddress);
  const edges = mergeEdges(rawEdges, conditions);
  const byAddress = new Map<string, IndexEntity>();
  for (const node of nodes) {
    if (!byAddress.has(node.address)) byAddress.set(node.address, toEntity(registry, node, conditions));
  }
  return {
    bundle,
    nodes,
    entities: [...byAddress.values()],
    byAddress,
    edges,
    incoming: groupEdges(edges, (edge) => baseAddress(edge.to)),
    outgoing: groupEdges(edges, (edge) => edge.from),
    tree,
    treeByAddress,
    impact: buildImpactRows(bundle, registry.switchKind),
    brokenLinks: links.flatMap((item) => item.broken),
    switchKind: registry.switchKind,
  };
};
