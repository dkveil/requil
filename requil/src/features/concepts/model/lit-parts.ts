import { findStage, resolveStageParts } from '@core/concepts';
import type { ConceptDef } from '@core/model';

export type LitPartView = { address: string; conceptId: string; conceptName: string; name: string; color: string };

export const litPartsOf = (concepts: ConceptDef[], addresses: readonly string[], colors: Map<string, string>, unplannedName: string): LitPartView[] =>
  resolveStageParts(concepts, addresses).flatMap((part) => {
    const concept = concepts.find((candidate) => candidate.id === part.conceptId);
    if (!concept) return [];
    const stage = part.stageId ? findStage(concept, part.stageId) : null;
    return [{ address: part.address, conceptId: concept.id, conceptName: concept.name, name: stage?.name ?? unplannedName, color: colors.get(concept.id) ?? '' }];
  });
