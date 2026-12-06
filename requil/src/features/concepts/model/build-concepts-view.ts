import { conceptOwners, type BuiltState, type PlanConceptCount } from '@core/concepts';
import type { ConceptDef, ConceptStatus } from '@core/model';
import type { MapPanelLabels } from '@core/views';
import type { SwitchEngine, SwitchState } from '@core/switches';
import type { SwitchesGroupView } from '@features/switches';
import { buildStageParts, shownStageOf, type StagePartView } from './build-stage-parts';
import { conceptKey, LOOSE_SCOPE } from './concept-keys';
import { rowMembers, scopeGroups } from './scope-groups';

export type ConceptSectionView = {
  id: string;
  name: string;
  status: ConceptStatus;
  group: string;
  color: string;
  isOn: boolean;
  isExpanded: boolean;
  ticked: string[];
  total: number;
  groups: SwitchesGroupView[];
  stages: StagePartView[];
  shownStage: string;
};

export type ConceptBlockView = { heading: string; concepts: ConceptSectionView[] };

export type LooseSectionView = { ticked: string[]; groups: SwitchesGroupView[] };

export type ConceptsView = {
  blocks: ConceptBlockView[];
  loose: LooseSectionView | null;
  conceptIds: string[];
  isBaselineOnly: boolean;
  built: BuiltState;
};

type BuildConceptsViewParams = {
  concepts: ConceptDef[];
  colors: Map<string, string>;
  engine: SwitchEngine;
  selection: SwitchState;
  groups: SwitchesGroupView[];
  openGroups: string[];
  conceptsOff: string[];
  conceptStages: Record<string, string>;
  planCounts: PlanConceptCount[];
  built: BuiltState;
  currentOnly: boolean;
  foldedStages: string[];
  litStages: string[];
  labels: MapPanelLabels;
};

const toBlocks = (sections: ConceptSectionView[]): ConceptBlockView[] => {
  const blocks = new Map<string, ConceptSectionView[]>();
  for (const section of sections) blocks.set(section.group, [...(blocks.get(section.group) ?? []), section]);
  return [...blocks].map(([heading, concepts]) => ({ heading, concepts }));
};

export const buildConceptsView = (params: BuildConceptsViewParams): ConceptsView => {
  const { concepts, colors, engine, selection, groups, openGroups, conceptsOff, conceptStages, planCounts, built, currentOnly, foldedStages, litStages, labels } = params;
  const owners = conceptOwners(concepts);
  const ownerId = (feature: string) => owners.get(feature)?.id ?? null;
  const sections = concepts.map((concept): ConceptSectionView => {
    const owned = concept.features.filter((feature) => ownerId(feature) === concept.id && !!engine.switchView(feature));
    const shownStage = shownStageOf(concept, conceptStages);
    return {
      id: concept.id,
      name: concept.name,
      status: concept.status,
      group: concept.group ?? '',
      color: colors.get(concept.id) ?? '',
      isOn: !conceptsOff.includes(concept.id),
      isExpanded: openGroups.includes(conceptKey(concept.id)),
      ticked: owned.filter((feature) => !!selection.values[feature]),
      total: owned.length,
      groups: scopeGroups(groups, concept.id, openGroups, labels, (row) => rowMembers(row).some((member) => ownerId(member.id) === concept.id)),
      stages: buildStageParts({
        concept,
        owned,
        selection,
        groups,
        counts: planCounts.find((count) => count.conceptId === concept.id) ?? null,
        state: { openGroups, foldedStages, litStages, shownStage },
        labels,
      }),
      shownStage,
    };
  });
  const looseGroups = scopeGroups(groups, LOOSE_SCOPE, openGroups, labels, (row) => rowMembers(row).every((member) => !owners.has(member.id)));
  const looseTicked = looseGroups.flatMap((group) => group.rows.flatMap(rowMembers)).filter((member) => member.isOn);
  return {
    blocks: toBlocks(sections),
    loose: looseGroups.length ? { ticked: looseTicked.map((member) => member.id), groups: looseGroups } : null,
    conceptIds: concepts.map((concept) => concept.id),
    isBaselineOnly: (!built.tracks || currentOnly) && concepts.every((concept) => conceptsOff.includes(concept.id)),
    built,
  };
};
