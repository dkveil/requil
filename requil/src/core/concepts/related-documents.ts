import { CONCEPT_TARGET, featureKindsOf, STAGE_TARGET, stageTargetId } from '@core/data';
import { buildProjectIndex, compareText, formatAddress, isVirtualNode, type ProjectIndex } from '@core/index';
import type { Bundle, ConceptDef, ConceptStage } from '@core/model';

export type RelatedDocument = { address: string; summary: string };

export type RelatedOptions = { index?: ProjectIndex; withConcept?: boolean };

const RELATED_LIMIT = 30;

const targetAddresses = (bundle: Bundle, concept: ConceptDef, stage: ConceptStage | null, withConcept: boolean) => {
  const [switchKind] = featureKindsOf(bundle);
  const stages = stage ? [stage] : (concept.stages ?? []);
  const features = stage ? stage.features : concept.features;
  return new Set([
    ...(withConcept ? [formatAddress(CONCEPT_TARGET, concept.id)] : []),
    ...stages.map((item) => formatAddress(STAGE_TARGET, stageTargetId(concept.id, item.id))),
    ...(switchKind ? features.map((id) => formatAddress(switchKind, id)) : []),
  ]);
};

const isDocument = (bundle: Bundle, index: ProjectIndex, address: string) => {
  const entity = index.byAddress.get(address);
  return !!entity && !isVirtualNode(entity) && !featureKindsOf(bundle).includes(entity.kind);
};

export const relatedDocuments = (bundle: Bundle, concept: ConceptDef, stage: ConceptStage | null = null, { index = buildProjectIndex(bundle), withConcept = true }: RelatedOptions = {}): RelatedDocument[] => {
  const targets = targetAddresses(bundle, concept, stage, withConcept);
  const sources = new Set(
    [...targets].flatMap((target) => (index.incoming.get(target) ?? []).map((edge) => edge.from)).filter((address) => isDocument(bundle, index, address)),
  );
  return [...sources]
    .sort(compareText)
    .map((address) => ({ address, summary: index.byAddress.get(address)?.summary ?? '' }));
};

export const relatedDocumentsBlocks = (bundle: Bundle, concept: ConceptDef, stage: ConceptStage | null): string[] => {
  const related = relatedDocuments(bundle, concept, stage);
  if (!related.length) return [];
  const shown = related.slice(0, RELATED_LIMIT);
  const lines = shown.map((item) => `- \`${item.address}\`${item.summary ? `: ${item.summary}` : ''}`);
  const rest = related.length - shown.length;
  return [`## Related documents (${related.length})`, [...lines, ...(rest ? [`- and ${rest} more: \`requil refs <project dir> @concept/${concept.id} --in\``] : [])].join('\n')];
};
