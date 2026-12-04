import { conceptFilePath } from '@core/bundle/bundle-paths';
import { readStringList } from '@core/data';
import type { Bundle, Finding } from '@core/model';
import { loadSwitchesConfig } from '@core/switches';
import { checkAreaOrder } from './check-area-order';
import { checkConceptStages, type RequiresOf } from './concept-stages';

export const checkConcepts = (bundle: Bundle): Finding[] => {
  if (!bundle.concepts.length) return [];
  const config = loadSwitchesConfig(bundle).config;
  if (!config) {
    return [{ level: 'warning', code: 'concept-without-switches', message: 'The project has concepts but no switches.yaml, so concept features cannot be resolved.' }];
  }
  const switchKind = config.kind;
  const switches = new Map((bundle.entities[switchKind] ?? []).map((entity) => [entity.id, entity]));
  const requiresOf: RequiresOf = (feature) => readStringList(switches.get(feature)?.data, config.fields.requires);
  const owner = new Map<string, string>();
  const findings: Finding[] = [];
  for (const concept of bundle.concepts) {
    const file = conceptFilePath(concept.id);
    for (const feature of concept.features) {
      if (!switches.has(feature)) {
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
    findings.push(...checkConceptStages(concept, requiresOf));
  }
  return [...findings, ...checkAreaOrder(bundle)];
};
