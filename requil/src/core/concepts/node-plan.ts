import { isRecord, readText } from '@core/data';
import type { Bundle, ConceptDef } from '@core/model';
import { conceptStages, stageIndexByFeature } from './concept-stages';
import { conceptOwners } from './mask-switch-state';

export type PlanSource = 'switch' | 'plannedBy';

export type NodePlan = {
  conceptId: string;
  conceptName: string;
  stageId: string | null;
  stageName: string | null;
  stageIndex: number;
  feature: string | null;
  label: string;
  source: PlanSource;
  isStart: boolean;
};

export type PlanResolver = (chain: unknown[]) => NodePlan | null;

export type EvidenceLine = { repo: string; file: string; commit: string; endpoint: string };

export const PLANNED_BY_KEY = 'plannedBy';
const STATE_KEY = 'state';
const EVIDENCE_KEY = 'evidence';
const BUILT_STATE = 'built';
const PLANNED_BY_SEPARATOR = '/';
const NO_STAGE = -1;

type PlanPart = Omit<NodePlan, 'source' | 'isStart'>;

const planIn = (concept: ConceptDef, feature: string | null, stageId: string | null): PlanPart => {
  const stages = conceptStages(concept);
  const index = stageId ? stages.findIndex((stage) => stage.id === stageId) : feature ? (stageIndexByFeature(concept).get(feature) ?? NO_STAGE) : NO_STAGE;
  const stage = stages[index] ?? null;
  return {
    conceptId: concept.id,
    conceptName: concept.name,
    stageId: stage?.id ?? null,
    stageName: stage?.name ?? null,
    stageIndex: stage ? index : NO_STAGE,
    feature,
    label: stage?.name ?? concept.name,
  };
};

export const isBuiltNode = (data: unknown) => readText(data, STATE_KEY) === BUILT_STATE;

export const evidenceLines = (data: unknown): EvidenceLine[] => {
  const evidence = isRecord(data) ? data[EVIDENCE_KEY] : null;
  if (!Array.isArray(evidence)) return [];
  return evidence.filter(isRecord).map((entry) => ({
    repo: readText(entry, 'repo'),
    file: readText(entry, 'file'),
    commit: readText(entry, 'commit'),
    endpoint: readText(entry, 'endpoint'),
  }));
};

export const createPlanResolver = (bundle: Bundle): PlanResolver => {
  const owners = conceptOwners(bundle.concepts);
  const conditionField = bundle.conditions.when;
  const switchPlan = (data: unknown): PlanPart | null => {
    const feature = conditionField ? readText(data, conditionField) : '';
    const owner = feature ? owners.get(feature) : null;
    return owner ? planIn(owner, feature, null) : null;
  };
  const plannedByPlan = (data: unknown): PlanPart | null => {
    const [conceptId = '', part = '', ...rest] = readText(data, PLANNED_BY_KEY).split(PLANNED_BY_SEPARATOR);
    const concept = bundle.concepts.find((candidate) => candidate.id === conceptId);
    if (!concept || rest.length) return null;
    const isStage = conceptStages(concept).some((stage) => stage.id === part);
    if (isStage) return planIn(concept, null, part);
    return planIn(concept, concept.features.includes(part) ? part : null, null);
  };
  const ownPlan = (data: unknown): Omit<NodePlan, 'isStart'> | null => {
    const bySwitch = switchPlan(data);
    if (bySwitch) return { ...bySwitch, source: 'switch' };
    const byPlannedBy = plannedByPlan(data);
    return byPlannedBy ? { ...byPlannedBy, source: 'plannedBy' } : null;
  };
  return (chain) => {
    for (const [index, data] of chain.entries()) {
      const found = ownPlan(data);
      if (found) return { ...found, isStart: index === 0 };
    }
    return null;
  };
};

export type PlanStageCount = { stageId: string | null; name: string; nodes: number; built: number };

export type PlanConceptCount = { conceptId: string; name: string; stages: PlanStageCount[] };

export type PlannedNode = { plan: NodePlan | null; isBuilt: boolean };

export const countPlans = (concepts: ConceptDef[], nodes: PlannedNode[]): PlanConceptCount[] =>
  concepts.flatMap((concept): PlanConceptCount[] => {
    const own = nodes.filter((node) => node.plan?.conceptId === concept.id);
    if (!own.length) return [];
    const countFor = (stageId: string | null, name: string): PlanStageCount => {
      const inStage = own.filter((node) => (node.plan?.stageId ?? null) === stageId);
      return { stageId, name, nodes: inStage.length, built: inStage.filter((node) => node.isBuilt).length };
    };
    const staged = conceptStages(concept).map((stage) => countFor(stage.id, stage.name));
    const unstaged = countFor(null, '');
    return [{ conceptId: concept.id, name: concept.name, stages: unstaged.nodes ? [...staged, unstaged] : staged }];
  });
