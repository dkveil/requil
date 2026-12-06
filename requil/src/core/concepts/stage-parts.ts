import type { ConceptDef } from '@core/model';
import { conceptStages, stageAddress } from './concept-stages';

export const UNPLANNED_STAGE_ID = ':not-planned';

const ADDRESS_SEPARATOR = '/';

export type StagePart = { address: string; conceptId: string; stageId: string | null };

export const unplannedAddress = (conceptId: string) => stageAddress(conceptId, UNPLANNED_STAGE_ID);

export const stagePartAddress = (conceptId: string, stageId: string | null) => (stageId ? stageAddress(conceptId, stageId) : unplannedAddress(conceptId));

const parsePart = (concepts: ConceptDef[], address: string): StagePart | null => {
  const at = address.indexOf(ADDRESS_SEPARATOR);
  if (at <= 0) return null;
  const conceptId = address.slice(0, at);
  const stageId = address.slice(at + 1);
  const concept = concepts.find((candidate) => candidate.id === conceptId);
  if (!concept) return null;
  if (stageId === UNPLANNED_STAGE_ID) return { address, conceptId, stageId: null };
  return conceptStages(concept).some((stage) => stage.id === stageId) ? { address, conceptId, stageId } : null;
};

export const resolveStageParts = (concepts: ConceptDef[], addresses: readonly string[]): StagePart[] => {
  const seen = new Set<string>();
  return addresses.flatMap((address) => {
    if (seen.has(address)) return [];
    seen.add(address);
    const part = parsePart(concepts, address);
    return part ? [part] : [];
  });
};
