import type { ConceptDef } from '@core/model';
import type { SwitchEngine, SwitchState } from '@core/switches';
import { featuresThroughStage } from './concept-stages';

export type ConceptStageChoice = Record<string, string>;

export const conceptOwners = (concepts: ConceptDef[]): Map<string, ConceptDef> => {
  const owners = new Map<string, ConceptDef>();
  for (const concept of concepts) for (const feature of concept.features) if (!owners.has(feature)) owners.set(feature, concept);
  return owners;
};

const stageLimits = (concepts: ConceptDef[], conceptStages: ConceptStageChoice) => {
  const limits = new Map<string, Set<string>>();
  for (const concept of concepts) {
    const stageId = conceptStages[concept.id];
    const shown = stageId ? featuresThroughStage(concept, stageId) : null;
    if (shown) limits.set(concept.id, shown);
  }
  return limits;
};

export const maskSwitchState = (
  engine: SwitchEngine,
  state: SwitchState,
  concepts: ConceptDef[],
  conceptsOff: string[],
  conceptStages: ConceptStageChoice = {},
): SwitchState => {
  if (!concepts.length) return state;
  const hidden = new Set(conceptsOff);
  const limits = stageLimits(concepts, conceptStages);
  if (!hidden.size && !limits.size) return state;
  const isMasked = (feature: string, concept: ConceptDef) => hidden.has(concept.id) || limits.get(concept.id)?.has(feature) === false;
  let masked = state;
  for (const [feature, concept] of conceptOwners(concepts)) {
    if (!isMasked(feature, concept) || !masked.values[feature] || engine.switchView(feature)?.choice) continue;
    masked = engine.set(masked, feature, false);
  }
  return masked;
};
