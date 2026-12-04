import { CONCEPT_TARGET, conceptFile, FEATURE_TARGET, featureKindsOf, isVirtualKind, STAGE_TARGET, stageTargetId } from '@core/data';
import type { Bundle } from '@core/model';

import { formatAddress } from './address';
import type { RawEdge } from './collect-edges';
import type { IndexNode } from './index.types';
import type { NodeRegistry } from './node-registry';

const SUMMARY_MAX_CHARS = 140;
const ELLIPSIS = '...';
const FEATURES_PATH = 'features';
const STAGES_PATH = 'stages';

export const isVirtualNode = (node: { kind: string }) => isVirtualKind(node.kind);

export const virtualNodes = (bundle: Bundle): IndexNode[] =>
  bundle.concepts.flatMap((concept) => {
    const file = conceptFile(concept.id);
    const conceptNode: IndexNode = { kind: CONCEPT_TARGET, id: concept.id, address: formatAddress(CONCEPT_TARGET, concept.id), data: { ...concept }, file };
    const stages = (concept.stages ?? []).map<IndexNode>((stage) => {
      const id = stageTargetId(concept.id, stage.id);
      return { kind: STAGE_TARGET, id, address: formatAddress(STAGE_TARGET, id), data: { ...stage, concept: concept.id }, file };
    });
    return [conceptNode, ...stages];
  });

export const featureAddress = (bundle: Bundle, ids: Map<string, Set<string>>, id: string): string | null => {
  const kind = featureKindsOf(bundle).find((candidate) => ids.get(candidate)?.has(id));
  return kind ? formatAddress(kind, id) : null;
};

export const canonicalKindId = (bundle: Bundle, ids: Map<string, Set<string>>, kind: string, id: string): string | null =>
  kind === FEATURE_TARGET ? featureAddress(bundle, ids, id) : formatAddress(kind, id);

const listOf = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []);

export const virtualEdges = (registry: NodeRegistry, node: IndexNode): RawEdge[] => {
  if (!isVirtualNode(node)) return [];
  const edge = (path: string, rel: RawEdge['rel'], to: string | null): RawEdge[] => (to ? [{ from: node.address, path, rel, to, node, local: [] }] : []);
  const features = listOf(node.data[FEATURES_PATH]).flatMap((id) => edge(FEATURES_PATH, 'ref', featureAddress(registry.bundle, registry.ids, id)));
  if (node.kind !== CONCEPT_TARGET) return features;
  const stages = Array.isArray(node.data[STAGES_PATH]) ? node.data[STAGES_PATH] : [];
  const stageEdges = stages.flatMap((stage) => {
    const stageId = typeof stage === 'object' && stage && 'id' in stage && typeof stage.id === 'string' ? stage.id : '';
    return stageId ? edge(STAGES_PATH, 'child', formatAddress(STAGE_TARGET, stageTargetId(node.id, stageId))) : [];
  });
  return [...stageEdges, ...features];
};

const cut = (text: string) => {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= SUMMARY_MAX_CHARS) return clean;
  const head = clean.slice(0, SUMMARY_MAX_CHARS);
  const space = head.lastIndexOf(' ');
  return `${(space > 0 ? head.slice(0, space) : head).trimEnd()}${ELLIPSIS}`;
};

const countText = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

export const virtualSummary = (bundle: Bundle, node: IndexNode): string => {
  const name = typeof node.data.name === 'string' ? node.data.name : node.id;
  const summary = typeof node.data.summary === 'string' ? node.data.summary : '';
  const features = countText(listOf(node.data[FEATURES_PATH]).length, 'feature');
  if (node.kind === STAGE_TARGET) {
    const concept = bundle.concepts.find((item) => item.id === node.data.concept);
    const position = (concept?.stages ?? []).findIndex((stage) => stageTargetId(concept?.id ?? '', stage.id) === node.id) + 1;
    const head = `Stage ${position} of ${concept?.name ?? ''}: ${name} (${features})`;
    return cut(summary ? `${head}. ${summary}` : head);
  }
  const head = `Concept ${name} (${features})`;
  return cut(summary ? `${head}: ${summary}` : head);
};
