import { conceptStages, entityTitleOf, relatedDocuments, stageAddress, stageTemporaries, UNPLANNED_STAGE_ID, unplannedFeatures, type PlanConceptCount, type RelatedDocument } from '@core/concepts';
import { formatAddress, parseAddress, type ProjectIndex } from '@core/index';
import type { Bundle, ConceptDef, ConceptStage, ConceptStatus, Entity } from '@core/model';
import { projectPlanCounts, stageAreas, treeViewsOf, type ProjectPlanNode, type TreeViewKinds } from '@core/views';

export type StageDocLink = { kind: string; id: string; label: string };

export type StageDocArea = StageDocLink & { steps: number; built: number; viewId: string | null; isSwitch: boolean };

export type StageDocTemporary = StageDocLink & { endName: string | null };

export type StageDocSwitch = { id: string; name: string };

export type StageDocSection = {
  key: string;
  id: string | null;
  position: number;
  name: string;
  address: string;
  summary: string;
  notes: string;
  nodes: number;
  built: number;
  areas: StageDocArea[];
  switches: StageDocSwitch[];
  starting: StageDocTemporary[];
  ending: StageDocTemporary[];
  related: RelatedDocument[];
};

export type ConceptDoc = {
  id: string;
  name: string;
  status: ConceptStatus;
  summary: string;
  stages: StageDocSection[];
  unplanned: StageDocSection | null;
};

type DocContext = { bundle: Bundle; nodes: ProjectPlanNode[]; counts: PlanConceptCount[]; index: ProjectIndex; trees: TreeViewKinds[]; switchKind: string; unplannedName: string };

export type StagesDocInput = { bundle: Bundle; nodes: ProjectPlanNode[]; index: ProjectIndex; switchKind: string; unplannedName: string; conceptIds?: string[] };

const SUMMARY_TITLE_END = ': ';

const labelOf = ({ bundle, index }: DocContext, entity: Entity) => {
  const title = entityTitleOf(bundle, entity);
  if (title !== entity.id) return title;
  const summary = index.byAddress.get(formatAddress(entity.kind, entity.id))?.summary ?? '';
  const end = summary.indexOf(SUMMARY_TITLE_END);
  return (end > 0 ? summary.slice(0, end) : summary) || title;
};

const linkOf = (context: DocContext, entity: Entity): StageDocLink => ({ kind: entity.kind, id: entity.id, label: labelOf(context, entity) });

const isTreeKind = ({ trees }: DocContext, address: string) => trees.some((tree) => tree.kinds.includes(parseAddress(address).kind ?? ''));

const switchesOf = ({ bundle, switchKind }: DocContext, ids: string[]): StageDocSwitch[] =>
  ids.map((id) => {
    const entity = (bundle.entities[switchKind] ?? []).find((candidate) => candidate.id === id);
    return { id, name: entity ? entityTitleOf(bundle, entity) : id };
  });

const areasOf = (context: DocContext, conceptId: string, stageId: string | null): StageDocArea[] =>
  stageAreas(context.nodes, conceptId, stageId).map((area) => ({
    ...linkOf(context, area.entity),
    steps: area.steps,
    built: area.built,
    viewId: context.trees.find((tree) => tree.kinds.includes(area.entity.kind))?.viewId ?? null,
    isSwitch: area.source === 'switch',
  }));

const countOf = ({ counts }: DocContext, conceptId: string, stageId: string | null) => {
  const count = counts.find((item) => item.conceptId === conceptId)?.stages.find((stage) => stage.stageId === stageId);
  return { nodes: count?.nodes ?? 0, built: count?.built ?? 0 };
};

const stageSection = (context: DocContext, concept: ConceptDef, stage: ConceptStage, position: number): StageDocSection => {
  const areas = areasOf(context, concept.id, stage.id);
  const { starting, ending } = stageTemporaries(context.bundle, concept, stage);
  return {
    key: stage.id,
    id: stage.id,
    position,
    name: stage.name,
    address: stageAddress(concept.id, stage.id),
    summary: stage.summary?.trim() ?? '',
    notes: stage.notes?.trim() ?? '',
    ...countOf(context, concept.id, stage.id),
    areas,
    switches: switchesOf(context, stage.features),
    starting: starting.map(({ entity, end }) => ({ ...linkOf(context, entity), endName: end?.stageName ?? null })),
    ending: ending.map((entity) => ({ ...linkOf(context, entity), endName: stage.name })),
    related: relatedDocuments(context.bundle, concept, stage, { index: context.index, withConcept: false }).filter((item) => !isTreeKind(context, item.address)),
  };
};

const unplannedSection = (context: DocContext, concept: ConceptDef): StageDocSection | null => {
  const areas = areasOf(context, concept.id, null);
  const features = unplannedFeatures(concept);
  if (!areas.length && !features.length) return null;
  return {
    key: UNPLANNED_STAGE_ID,
    id: null,
    position: 0,
    name: context.unplannedName,
    address: '',
    summary: '',
    notes: '',
    ...countOf(context, concept.id, null),
    areas,
    switches: switchesOf(context, features),
    starting: [],
    ending: [],
    related: [],
  };
};

const conceptDoc = (context: DocContext, concept: ConceptDef): ConceptDoc => {
  const stages = conceptStages(concept);
  return {
    id: concept.id,
    name: concept.name,
    status: concept.status,
    summary: concept.summary?.trim() ?? '',
    stages: stages.map((stage, index) => stageSection(context, concept, stage, index + 1)),
    unplanned: stages.length ? unplannedSection(context, concept) : null,
  };
};

export const buildStagesDoc = ({ bundle, nodes, index, switchKind, unplannedName, conceptIds }: StagesDocInput): ConceptDoc[] => {
  const context: DocContext = { bundle, nodes, counts: projectPlanCounts(bundle, nodes), index, trees: treeViewsOf(bundle), switchKind, unplannedName };
  const shown = conceptIds ? bundle.concepts.filter((concept) => conceptIds.includes(concept.id)) : bundle.concepts;
  return shown.map((concept) => conceptDoc(context, concept));
};
