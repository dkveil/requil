import { conceptStages, stageAddress, stageIndexByFeature, stagePartAddress, type PlanConceptCount } from '@core/concepts';
import type { MapPanelLabels } from '@core/views';
import type { ConceptDef } from '@core/model';
import type { SwitchState } from '@core/switches';
import type { SwitchesGroupView } from '@features/switches';
import { rowMembers, scopeGroups } from './scope-groups';

export type StagePartView = {
  id: string | null;
  name: string;
  position: number;
  address: string;
  scope: string;
  ticked: string[];
  total: number;
  nodes: number;
  built: number;
  isFolded: boolean;
  isLit: boolean;
  isOffMap: boolean;
  groups: SwitchesGroupView[];
};

export type StagePartState = { openGroups: string[]; foldedStages: readonly string[]; litStages: readonly string[]; shownStage: string };

type BuildStagePartsParams = {
  concept: ConceptDef;
  owned: string[];
  selection: SwitchState;
  groups: SwitchesGroupView[];
  counts: PlanConceptCount | null;
  state: StagePartState;
  labels: MapPanelLabels;
};

export const buildStageParts = ({ concept, owned, selection, groups, counts, state, labels }: BuildStagePartsParams): StagePartView[] => {
  const stages = conceptStages(concept);
  if (!stages.length) return [];
  const stageOf = stageIndexByFeature(concept);
  const shownIndex = stages.findIndex((stage) => stage.id === state.shownStage);
  const part = (id: string | null, name: string, position: number, features: string[]): StagePartView => {
    const scope = stagePartAddress(concept.id, id);
    const inPart = new Set(features);
    const count = counts?.stages.find((stage) => stage.stageId === id);
    return {
      id,
      name,
      position,
      address: id ? stageAddress(concept.id, id) : '',
      scope,
      ticked: features.filter((feature) => !!selection.values[feature]),
      total: features.length,
      nodes: count?.nodes ?? 0,
      built: count?.built ?? 0,
      isFolded: state.foldedStages.includes(scope),
      isLit: state.litStages.includes(scope),
      isOffMap: shownIndex >= 0 && (!id || position > shownIndex + 1),
      groups: scopeGroups(groups, scope, state.openGroups, labels, (row) => rowMembers(row).some((member) => inPart.has(member.id))),
    };
  };
  const planned = stages.map((stage, index) => part(stage.id, stage.name, index + 1, owned.filter((feature) => stageOf.get(feature) === index)));
  const unplanned = owned.filter((feature) => !stageOf.has(feature));
  return unplanned.length ? [...planned, part(null, labels.notPlanned, 0, unplanned)] : planned;
};

export const shownStageOf = (concept: ConceptDef, conceptStageChoice: Record<string, string>) => {
  const stageId = conceptStageChoice[concept.id];
  return stageId && conceptStages(concept).some((stage) => stage.id === stageId) ? stageId : '';
};
