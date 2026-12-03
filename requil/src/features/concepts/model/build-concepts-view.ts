import { conceptOwners } from '@core/concepts';
import type { ConceptDef, ConceptStatus } from '@core/model';
import type { SwitchEngine, SwitchState } from '@core/switches';
import type { SwitchesGroupView, SwitchesRowView } from '@features/switches';
import { conceptKey, groupKey, LOOSE_SCOPE } from './concept-keys';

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
};

export type ConceptBlockView = { heading: string; concepts: ConceptSectionView[] };

export type LooseSectionView = { ticked: string[]; groups: SwitchesGroupView[] };

export type ConceptsView = {
  blocks: ConceptBlockView[];
  loose: LooseSectionView | null;
  conceptIds: string[];
  isBaselineOnly: boolean;
};

type BuildConceptsViewParams = {
  concepts: ConceptDef[];
  colors: Map<string, string>;
  engine: SwitchEngine;
  selection: SwitchState;
  groups: SwitchesGroupView[];
  openGroups: string[];
  conceptsOff: string[];
};

type RowMember = { id: string; isOn: boolean };

const COUNTER_SEPARATOR = '/';

const rowMembers = (row: SwitchesRowView): RowMember[] =>
  row.type === 'switch' ? [{ id: row.id, isOn: row.isOn }] : row.options.map((option) => ({ id: option.id, isOn: option.on }));

const counterOf = (group: SwitchesGroupView, rows: SwitchesRowView[]) => {
  if (rows.length === group.rows.length) return group.counter;
  if (!group.counter.includes(COUNTER_SEPARATOR)) return String(rows.length);
  const members = rows.flatMap(rowMembers);
  return `${members.filter((member) => member.isOn).length}${COUNTER_SEPARATOR}${members.length}`;
};

const scopeGroups = (groups: SwitchesGroupView[], scope: string, openGroups: string[], belongs: (row: SwitchesRowView) => boolean) =>
  groups.flatMap((group) => {
    const rows = group.rows.filter(belongs);
    if (!rows.length) return [];
    return [{ name: group.name, rows, counter: counterOf(group, rows), isOpen: openGroups.includes(groupKey(scope, group.name)) }];
  });

const toBlocks = (sections: ConceptSectionView[]): ConceptBlockView[] => {
  const blocks = new Map<string, ConceptSectionView[]>();
  for (const section of sections) blocks.set(section.group, [...(blocks.get(section.group) ?? []), section]);
  return [...blocks].map(([heading, concepts]) => ({ heading, concepts }));
};

export const buildConceptsView = ({ concepts, colors, engine, selection, groups, openGroups, conceptsOff }: BuildConceptsViewParams): ConceptsView => {
  const owners = conceptOwners(concepts);
  const ownerId = (feature: string) => owners.get(feature)?.id ?? null;
  const sections = concepts.map((concept): ConceptSectionView => {
    const owned = concept.features.filter((feature) => ownerId(feature) === concept.id && !!engine.switchView(feature));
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
      groups: scopeGroups(groups, concept.id, openGroups, (row) => rowMembers(row).some((member) => ownerId(member.id) === concept.id)),
    };
  });
  const looseGroups = scopeGroups(groups, LOOSE_SCOPE, openGroups, (row) => rowMembers(row).every((member) => !owners.has(member.id)));
  const looseTicked = looseGroups.flatMap((group) => group.rows.flatMap(rowMembers)).filter((member) => member.isOn);
  return {
    blocks: toBlocks(sections),
    loose: looseGroups.length ? { ticked: looseTicked.map((member) => member.id), groups: looseGroups } : null,
    conceptIds: concepts.map((concept) => concept.id),
    isBaselineOnly: concepts.every((concept) => conceptsOff.includes(concept.id)),
  };
};
