import { conceptOwners } from '@core/concepts';
import type { ConceptDef } from '@core/model';

export type ConceptMark = { id: string; name: string; color: string };

export type ConceptMarks = ReadonlyMap<string, ConceptMark>;

export const buildConceptMarks = (concepts: ConceptDef[], colors: ReadonlyMap<string, string>): ConceptMarks =>
  new Map([...conceptOwners(concepts)].map(([feature, concept]) => [feature, { id: concept.id, name: concept.name, color: colors.get(concept.id) ?? '' }]));
