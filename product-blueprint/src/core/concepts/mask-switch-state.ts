import type { ConceptDef } from '@core/model';
import type { SwitchEngine, SwitchState } from '@core/switches';

export const conceptOwners = (concepts: ConceptDef[]): Map<string, ConceptDef> => {
  const owners = new Map<string, ConceptDef>();
  for (const concept of concepts) for (const feature of concept.features) if (!owners.has(feature)) owners.set(feature, concept);
  return owners;
};

export const maskSwitchState = (engine: SwitchEngine, state: SwitchState, concepts: ConceptDef[], conceptsOff: string[]): SwitchState => {
  if (!conceptsOff.length || !concepts.length) return state;
  const hidden = new Set(conceptsOff);
  let masked = state;
  for (const [feature, concept] of conceptOwners(concepts)) {
    if (!hidden.has(concept.id) || !masked.values[feature] || engine.switchView(feature)?.choice) continue;
    masked = engine.set(masked, feature, false);
  }
  return masked;
};
