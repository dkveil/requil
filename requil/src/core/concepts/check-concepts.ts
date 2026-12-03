import { conceptFilePath } from '@core/bundle/bundle-paths';
import type { Bundle, Finding } from '@core/model';
import { loadSwitchesConfig } from '@core/switches';

export const checkConcepts = (bundle: Bundle): Finding[] => {
  if (!bundle.concepts.length) return [];
  const switchKind = loadSwitchesConfig(bundle).config?.kind;
  if (!switchKind) {
    return [{ level: 'warning', code: 'concept-without-switches', message: 'The project has concepts but no switches.yaml, so concept features cannot be resolved.' }];
  }
  const known = new Set((bundle.entities[switchKind] ?? []).map((entity) => entity.id));
  const owner = new Map<string, string>();
  const findings: Finding[] = [];
  for (const concept of bundle.concepts) {
    const file = conceptFilePath(concept.id);
    for (const feature of concept.features) {
      if (!known.has(feature)) {
        findings.push({ level: 'error', code: 'concept-feature-unknown', message: `Concept “${concept.id}” lists “${feature}”, which is not a ${switchKind}.`, file });
        continue;
      }
      const first = owner.get(feature);
      if (first) {
        findings.push({ level: 'warning', code: 'concept-feature-shared', message: `“${feature}” is in concepts “${first}” and “${concept.id}”; the first one owns it.`, file });
        continue;
      }
      owner.set(feature, concept.id);
    }
  }
  return findings;
};
