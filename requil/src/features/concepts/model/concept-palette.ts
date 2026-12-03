import { CONCEPT_PALETTE, conceptColors } from '@core/concepts';
import type { ConceptDef } from '@core/model';

const isCssColor = (value: string) => CSS.supports('color', value);

const paletteColor = (index: number) => CONCEPT_PALETTE[index % CONCEPT_PALETTE.length] ?? CONCEPT_PALETTE[0];

export const resolveConceptColors = (concepts: ConceptDef[]): Map<string, string> => {
  const declared = conceptColors(concepts);
  return new Map(
    concepts.map((concept, index) => {
      const color = declared.get(concept.id) ?? '';
      return [concept.id, isCssColor(color) ? color : paletteColor(index)];
    }),
  );
};
