import { readText } from '@core/data';
import type { Bundle, ConceptStage } from '@core/model';
import { loadSwitchesConfig } from '@core/switches';
import { stageAddress } from './concept-stages';
import { PLANNED_BY_KEY } from './node-plan';
import { planAreaTarget, type AreaTarget, type AreaTargetConcept, type AreaTargetStage } from './plan-area-target';

export type AreaStageRequest = { entry: { kind: string; id: string }; name?: string; target?: AreaTarget; remove?: boolean };

export type AreaStagePlan = {
  entry: { kind: string; id: string };
  previous: string;
  plannedBy: string | null;
  concept: AreaTargetConcept | null;
  stage: AreaTargetStage | null;
  stages: ConceptStage[] | null;
  isChange: boolean;
};

export type AreaStagePlanResult = { plan: AreaStagePlan; error: null } | { plan: null; error: string };

const refuse = (error: string): AreaStagePlanResult => ({ plan: null, error });

const removal = (entry: AreaStageRequest['entry'], previous: string): AreaStagePlanResult => {
  if (!previous) return refuse(`${entry.kind}/${entry.id} has no plan of its own to remove.`);
  return { error: null, plan: { entry, previous, plannedBy: null, concept: null, stage: null, stages: null, isChange: true } };
};

export const planAreaStage = (bundle: Bundle, request: AreaStageRequest): AreaStagePlanResult => {
  const { entry } = request;
  const entity = (bundle.entities[entry.kind] ?? []).find((candidate) => candidate.id === entry.id);
  if (!entity) return refuse(`${entry.kind}/${entry.id} has no entity file, so it cannot carry a plan.`);
  const previous = readText(entity.data, PLANNED_BY_KEY);
  if (request.remove) return removal(entry, previous);
  const target = request.target ?? {};
  const fallbackName = request.name?.trim() || entry.id;
  const planned = planAreaTarget({ concepts: bundle.concepts, name: fallbackName, target, areaFeatures: [] });
  if (planned.error != null) return refuse(planned.error);
  const { concept, stage, stages } = planned.target;
  if (concept.isNew && !loadSwitchesConfig(bundle).config) return refuse('The project has no valid switches.yaml, so a new concept cannot be created; choose an existing one.');
  const plannedBy = stage ? stageAddress(concept.id, stage.id) : concept.id;
  const createsSomething = concept.isNew || !!stage?.isNew;
  return {
    error: null,
    plan: { entry, previous, plannedBy, concept, stage, stages: stage?.isNew ? stages : null, isChange: createsSomething || plannedBy !== previous },
  };
};
