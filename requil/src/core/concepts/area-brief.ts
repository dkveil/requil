import { readPath, titleFieldOf } from '@core/data';
import { formatAddress } from '@core/index/address';
import type { Bundle, ConceptDef, ConceptStage, Entity } from '@core/model';
import { stageAddress } from './concept-stages';
import { entityChain, entityParents } from './entity-chain';
import { createPlanResolver, type NodePlan } from './node-plan';
import { createTemporaryResolver, ownTemporary } from './temporary';

const code = (text: string) => `\`${text}\``;

export const entityTitleOf = (bundle: Bundle, entity: Entity) => {
  const kind = bundle.kinds[entity.kind];
  const field = kind ? titleFieldOf(kind) : null;
  const title = field ? readPath(entity.data, field) : null;
  return typeof title === 'string' && title.trim() ? title.trim() : entity.id;
};

const isIn = (plan: NodePlan | null, concept: ConceptDef, stage: ConceptStage | null) => !!plan && plan.conceptId === concept.id && (!stage || plan.stageId === stage.id);

export type StageTemporary = { entity: Entity; end: { stageId: string; stageName: string; address: string } | null };

export type StageTemporaries = { starting: StageTemporary[]; ending: Entity[] };

export const stageTemporaries = (bundle: Bundle, concept: ConceptDef, stage: ConceptStage | null): StageTemporaries => {
  const parents = entityParents(bundle);
  const resolvePlan = createPlanResolver(bundle);
  const resolveTemporary = createTemporaryResolver(bundle);
  const temporaries = Object.values(bundle.entities)
    .flat()
    .filter((entity) => ownTemporary(entity.data) != null);
  const starting = temporaries.flatMap((entity): StageTemporary[] => {
    if (!isIn(resolvePlan(entityChain(parents, entity).map((item) => item.data)), concept, stage)) return [];
    const end = resolveTemporary([entity.data])?.end ?? null;
    return [{ entity, end: end ? { stageId: end.stageId, stageName: end.stageName, address: stageAddress(end.conceptId, end.stageId) } : null }];
  });
  const ending = stage ? temporaries.filter((entity) => ownTemporary(entity.data) === stageAddress(concept.id, stage.id)) : [];
  return { starting, ending };
};

export const ownPlannedAreas = (bundle: Bundle, concept: ConceptDef, stage: ConceptStage | null): Entity[] => {
  const resolvePlan = createPlanResolver(bundle);
  return Object.values(bundle.entities)
    .flat()
    .filter((entity) => {
      const own = resolvePlan([entity.data]);
      return own?.source === 'plannedBy' && isIn(own, concept, stage);
    });
};

export const areaBriefBlocks = (bundle: Bundle, concept: ConceptDef, stage: ConceptStage | null): string[] => {
  const line = (entity: Entity, text: string) => `- ${entityTitleOf(bundle, entity)} (${code(formatAddress(entity.kind, entity.id))})${text}`;
  const planned = ownPlannedAreas(bundle, concept, stage);
  const { starting, ending } = stageTemporaries(bundle, concept, stage);
  const temporaryLines = [
    ...starting.map(({ entity, end }) => line(entity, `: build as a stop gap, ${end ? `removed in ${end.stageName} (${code(end.address)})` : 'its end is not decided yet'}`)),
    ...ending.map((entity) => line(entity, ': remove in this stage')),
  ];
  return [
    ...(planned.length ? [`## Planned areas (${planned.length})`, planned.map((entity) => line(entity, ' and the steps under it')).join('\n')] : []),
    ...(temporaryLines.length ? [`## Temporary areas (${temporaryLines.length})`, temporaryLines.join('\n')] : []),
  ];
};
