import type { ConceptDef } from '@core/model';

export const CONCEPT_PALETTE = ['#7c3aed', '#0d9488', '#d97706', '#2563eb', '#db2777', '#65a30d', '#0891b2', '#ea580c'] as const;

const FALLBACK_COLOR = CONCEPT_PALETTE[0];

export const conceptColor = (concept: ConceptDef, index: number): string => concept.color || CONCEPT_PALETTE[index % CONCEPT_PALETTE.length] || FALLBACK_COLOR;

export const conceptColors = (concepts: ConceptDef[]): Map<string, string> =>
  new Map(concepts.map((concept, index) => [concept.id, conceptColor(concept, index)]));
