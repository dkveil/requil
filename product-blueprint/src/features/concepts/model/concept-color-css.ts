import { conceptOwners } from '@core/concepts';
import type { ConceptDef } from '@core/model';

const ACCENT_STRENGTH = '78%';
const SOFT_STRENGTH = '76%';

const accentOf = (color: string) => `color-mix(in srgb,${color} ${ACCENT_STRENGTH},var(--m-text))`;

const declarations = (color: string) =>
  [
    `--m-accent:${accentOf(color)}`,
    `--m-accent-soft:color-mix(in srgb,${accentOf(color)} ${SOFT_STRENGTH},var(--m-surface))`,
    `--m-accent-bg:color-mix(in srgb,${color} var(--m-app-bg-mix),var(--m-surface))`,
    `--m-accent-line:color-mix(in srgb,${color} var(--m-app-line-mix),var(--m-surface))`,
  ].join(';');

const attributeSelector = (name: string, value: string) => `[${name}="${CSS.escape(value)}"]`;

export const conceptColorCss = (concepts: ConceptDef[], colors: Map<string, string>): string => {
  const featuresOf = new Map<string, string[]>();
  for (const [feature, concept] of conceptOwners(concepts)) featuresOf.set(concept.id, [...(featuresOf.get(concept.id) ?? []), feature]);
  return concepts
    .flatMap((concept) => {
      const color = colors.get(concept.id);
      if (!color) return [];
      const selectors = [
        attributeSelector('data-bp-concept', concept.id),
        ...(featuresOf.get(concept.id) ?? []).map((feature) => attributeSelector('data-feature', feature)),
      ];
      return [`:is(${selectors.join(',')}){${declarations(color)}}`];
    })
    .join('\n');
};
