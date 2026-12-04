import { CONCEPT_TARGET, splitStageTargetId, STAGE_TARGET } from '@core/data';

import { formatAddress, parseAddress } from '../address';
import type { ProjectIndex } from '../index.types';

export type ConceptScope = { address: string; name: string; ids: string[] } | { error: string };

export const conceptImpactIds = (index: ProjectIndex, text: string): ConceptScope | null => {
  const { kind, id } = parseAddress(text.trim());
  if (kind !== CONCEPT_TARGET && kind !== STAGE_TARGET) return null;
  const stageId = kind === STAGE_TARGET ? splitStageTargetId(id) : null;
  const conceptId = stageId ? stageId.conceptId : id;
  const concept = index.bundle.concepts.find((item) => item.id === conceptId);
  if (!concept) return { error: `There is no concept “${conceptId}”. Concepts: ${index.bundle.concepts.map((item) => item.id).join(', ') || 'none'}.` };
  if (kind === CONCEPT_TARGET) return { address: formatAddress(kind, concept.id), name: concept.name, ids: concept.features };
  const stage = (concept.stages ?? []).find((item) => item.id === stageId?.stageId);
  if (!stage) return { error: `Concept “${concept.id}” has no stage “${stageId?.stageId ?? id}”.` };
  return { address: formatAddress(kind, id), name: stage.name, ids: stage.features };
};
