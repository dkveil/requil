import { conceptStages, stageAddress, stageIndexByFeature, type PlanConceptCount } from '@core/concepts';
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
  groups: SwitchesGroupView[];
};

type BuildStagePartsParams = {
  concept: ConceptDef;
  owned: string[];
  selection: SwitchState;
  groups: SwitchesGroupView[];
  openGroups: string[];
  counts: PlanConceptCount | null;
};

const UNPLANNED_NAME = 'Not planned';
const UNPLANNED_SCOPE_ID = ':not-planned';

export const buildStageParts = ({ concept, owned, selection, groups, openGroups, counts }: BuildStagePartsParams): StagePartView[] => {
  const stages = conceptStages(concept);
  if (!stages.length) return [];
  const stageOf = stageIndexByFeature(concept);
  const part = (id: string | null, name: string, position: number, features: string[]): StagePartView => {
    const scope = stageAddress(concept.id, id ?? UNPLANNED_SCOPE_ID);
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
      groups: scopeGroups(groups, scope, openGroups, (row) => rowMembers(row).some((member) => inPart.has(member.id))),
    };
  };
  const planned = stages.map((stage, index) => part(stage.id, stage.name, index + 1, owned.filter((feature) => stageOf.get(feature) === index)));
  const unplanned = owned.filter((feature) => !stageOf.has(feature));
  return unplanned.length ? [...planned, part(null, UNPLANNED_NAME, 0, unplanned)] : planned;
};

export const shownStageOf = (concept: ConceptDef, conceptStageChoice: Record<string, string>) => {
  const stageId = conceptStageChoice[concept.id];
  return stageId && conceptStages(concept).some((stage) => stage.id === stageId) ? stageId : '';
};
