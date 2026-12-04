import { CONCEPT_TARGET, FEATURE_TARGET, featureKindsOf, STAGE_TARGET } from '@core/data';
import type { Bundle } from '@core/model';

import { compareText } from '../compare-text';

export const queryKinds = (bundle: Bundle): string[] => {
  const virtual = [
    ...(featureKindsOf(bundle).length ? [FEATURE_TARGET] : []),
    ...(bundle.concepts.length ? [CONCEPT_TARGET] : []),
    ...(bundle.concepts.some((concept) => concept.stages?.length) ? [STAGE_TARGET] : []),
  ];
  return [...Object.keys(bundle.kinds).sort(compareText), ...virtual];
};

export const matchesKind = (bundle: Bundle, kind: string, wanted: string) =>
  wanted === FEATURE_TARGET ? featureKindsOf(bundle).includes(kind) : kind === wanted;
