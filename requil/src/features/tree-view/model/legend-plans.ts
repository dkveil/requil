import { conceptStages, type PlanConceptCount } from '@core/concepts';
import type { ConceptDef } from '@core/model';

export type LegendPlan = PlanConceptCount & { needsHint: boolean };

const emptyCount = (concept: ConceptDef): PlanConceptCount => ({
  conceptId: concept.id,
  name: concept.name,
  stages: conceptStages(concept).map((stage) => ({ stageId: stage.id, name: stage.name, nodes: 0, built: 0 })),
});

export const legendPlans = (concepts: ConceptDef[], counts: PlanConceptCount[]): LegendPlan[] =>
  (counts.length ? counts : concepts.map(emptyCount)).map((count) => ({ ...count, needsHint: !count.stages.some((stage) => !!stage.stageId && stage.nodes > 0) }));
