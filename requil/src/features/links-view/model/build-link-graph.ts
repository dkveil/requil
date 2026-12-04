import { CONCEPT_TARGET, featureKindsOf, FEATURE_TARGET, STAGE_TARGET, VIRTUAL_KIND_LABELS } from '@core/data';
import { conceptColors } from '@core/concepts';
import { baseAddress, type EdgeRelation, type IndexEdge, type IndexEntity, type ProjectIndex } from '@core/index';
import type { LinkRelation, LinksViewConfig } from '@core/views';
import { addressTitle } from '@features/details';
import { FEATURE_COLOR, kindColor } from './kind-palette';
import type { LinkEdgeClass, LinkGraph, LinkGraphEdge, LinkGraphNode, LinkGroup, LinkNodeShape } from './link-graph.types';
import { signatureOf } from './seeded-random';

type BuildLinkGraphParams = { index: ProjectIndex; config: Pick<LinksViewConfig, 'kinds' | 'relations' | 'hideOrphans' | 'labels'> };

const RELATION_CLASS: Record<EdgeRelation, LinkEdgeClass> = {
  ref: 'reference',
  item: 'reference',
  key: 'reference',
  embed: 'reference',
  when: 'reference',
  unless: 'reference',
  child: 'hierarchy',
  link: 'link',
  mention: 'mention',
};

const CLASS_RELATION: Record<LinkEdgeClass, LinkRelation> = { reference: 'references', hierarchy: 'hierarchy', link: 'links', mention: 'mentions' };

const CLASS_RANK: Record<LinkEdgeClass, number> = { hierarchy: 3, reference: 2, link: 1, mention: 0 };

const MIN_RADIUS = 3.2;
const RADIUS_STEP = 1.35;
const MAX_RADIUS = 15;
const ALIAS_SEPARATOR = ':';
const LAYOUT_VERSION = 'layout-3';

const radiusOf = (degree: number) => Math.min(MAX_RADIUS, MIN_RADIUS + Math.sqrt(degree) * RADIUS_STEP);

const groupOf = (kind: string, featureKinds: Set<string>) => (featureKinds.has(kind) ? FEATURE_TARGET : kind);

const shapeOf = (group: string): LinkNodeShape => {
  if (group === FEATURE_TARGET) return 'feature';
  if (group === CONCEPT_TARGET) return 'concept';
  if (group === STAGE_TARGET) return 'stage';
  return 'entity';
};

const includedGroups = (index: ProjectIndex, kinds: string[] | undefined, featureKinds: Set<string>) => {
  const all = [...Object.keys(index.bundle.kinds).map((kind) => groupOf(kind, featureKinds)), FEATURE_TARGET, CONCEPT_TARGET, STAGE_TARGET];
  const wanted = kinds ? new Set(kinds.map((kind) => groupOf(kind, featureKinds))) : null;
  return [...new Set(all)].filter((group) => !wanted || wanted.has(group));
};

const groupLabel = (index: ProjectIndex, group: string, labels: BuildLinkGraphParams['config']['labels']) => {
  if (group === FEATURE_TARGET) return labels.features;
  if (group === CONCEPT_TARGET) return labels.concepts;
  if (group === STAGE_TARGET) return labels.stages;
  const kind = index.bundle.kinds[group];
  return kind?.plural ?? kind?.name ?? VIRTUAL_KIND_LABELS[group]?.plural ?? group;
};

const conceptOf = (entity: IndexEntity) => (entity.kind === STAGE_TARGET ? entity.id.split('/')[0] ?? '' : entity.id);

const edgeClass = (index: ProjectIndex, edge: IndexEdge, to: string): LinkEdgeClass => {
  const type = RELATION_CLASS[edge.rel];
  if (type !== 'reference' || edge.rel !== 'ref') return type;
  const parentOfFrom = index.treeByAddress.get(edge.from)?.ancestors.at(-1);
  const parentOfTo = index.treeByAddress.get(to)?.ancestors.at(-1);
  return parentOfFrom === to || parentOfTo === edge.from ? 'hierarchy' : type;
};

const collectEdges = (index: ProjectIndex, indexOf: Map<string, number>, relations: Set<LinkRelation>) => {
  const byPair = new Map<string, LinkGraphEdge>();
  for (const edge of index.edges) {
    const from = baseAddress(edge.from);
    const to = baseAddress(edge.to);
    if (from === to || to.includes(ALIAS_SEPARATOR)) continue;
    const source = indexOf.get(from);
    const target = indexOf.get(to);
    if (source == null || target == null) continue;
    const type = edgeClass(index, edge, to);
    if (!relations.has(CLASS_RELATION[type])) continue;
    const key = source < target ? `${source}:${target}` : `${target}:${source}`;
    const existing = byPair.get(key);
    if (existing && CLASS_RANK[existing.type] >= CLASS_RANK[type]) continue;
    byPair.set(key, { source, target, type });
  }
  return [...byPair.values()];
};

const neighboursOf = (count: number, edges: LinkGraphEdge[]) => {
  const neighbours: number[][] = Array.from({ length: count }, () => []);
  for (const edge of edges) {
    neighbours[edge.source]?.push(edge.target);
    neighbours[edge.target]?.push(edge.source);
  }
  return neighbours;
};

const toNode = (index: ProjectIndex, entity: IndexEntity, group: string, color: string): LinkGraphNode => ({
  address: entity.address,
  kind: entity.kind,
  id: entity.id,
  group,
  title: addressTitle(index.bundle, index, entity.address),
  shape: shapeOf(group),
  color,
  degree: 0,
  radius: MIN_RADIUS,
  condition: entity.condition,
});

const groupColors = (index: ProjectIndex, groups: string[]) => {
  let position = 0;
  return new Map(groups.map((group) => [group, shapeOf(group) === 'entity' ? kindColor(position++) : group === FEATURE_TARGET ? FEATURE_COLOR : '']));
};

const withOnly = (nodes: LinkGraphNode[], edges: LinkGraphEdge[], keep: (node: LinkGraphNode, position: number) => boolean) => {
  const remap = new Map<number, number>();
  const kept = nodes.filter((node, position) => {
    if (!keep(node, position)) return false;
    remap.set(position, remap.size);
    return true;
  });
  const remapped = edges.flatMap((edge) => {
    const source = remap.get(edge.source);
    const target = remap.get(edge.target);
    return source == null || target == null ? [] : [{ ...edge, source, target }];
  });
  return { nodes: kept, edges: remapped };
};

export const buildLinkGraph = ({ index, config }: BuildLinkGraphParams): LinkGraph => {
  const featureKinds = new Set(featureKindsOf(index.bundle));
  const groups = includedGroups(index, config.kinds, featureKinds);
  const wanted = new Set(groups);
  const colors = groupColors(index, groups);
  const concepts = conceptColors(index.bundle.concepts);
  const fullNodes = index.entities.flatMap((entity) => {
    const group = groupOf(entity.kind, featureKinds);
    if (!wanted.has(group)) return [];
    const color = shapeOf(group) === 'concept' || shapeOf(group) === 'stage' ? (concepts.get(conceptOf(entity)) ?? '') : (colors.get(group) ?? '');
    return [toNode(index, entity, group, color)];
  });
  const fullIndexOf = new Map(fullNodes.map((node, position) => [node.address, position]));
  const fullEdges = collectEdges(index, fullIndexOf, new Set(config.relations));
  const degrees = neighboursOf(fullNodes.length, fullEdges).map((list) => list.length);
  const { nodes, edges } = config.hideOrphans ? withOnly(fullNodes, fullEdges, (_node, position) => (degrees[position] ?? 0) > 0) : { nodes: fullNodes, edges: fullEdges };
  const neighbours = neighboursOf(nodes.length, edges);
  nodes.forEach((node, position) => {
    node.degree = neighbours[position]?.length ?? 0;
    node.radius = radiusOf(node.degree);
  });
  const counts = new Map<string, number>();
  for (const node of nodes) counts.set(node.group, (counts.get(node.group) ?? 0) + 1);
  const legend: LinkGroup[] = groups.flatMap((group) =>
    counts.get(group) ? [{ key: group, label: groupLabel(index, group, config.labels), color: colors.get(group) || 'var(--bp-lg-concept)', shape: shapeOf(group), count: counts.get(group) ?? 0 }] : [],
  );
  return {
    nodes,
    edges,
    neighbours,
    indexOf: new Map(nodes.map((node, position) => [node.address, position])),
    groups: legend,
    signature: signatureOf([LAYOUT_VERSION, ...nodes.map((node) => node.address), ...edges.map((edge) => `${edge.source}>${edge.target}`)]),
  };
};
