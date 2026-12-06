import { fillLabel, type MapPanelLabels } from '@core/views';
import type { SwitchesGroupView, SwitchesRowView } from '@features/switches';
import { groupKey } from './concept-keys';

export type RowMember = { id: string; isOn: boolean };

const COUNTER_SEPARATOR = '/';

export const rowMembers = (row: SwitchesRowView): RowMember[] =>
  row.type === 'switch' ? [{ id: row.id, isOn: row.isOn }] : row.options.map((option) => ({ id: option.id, isOn: option.on }));

const counterOf = (group: SwitchesGroupView, rows: SwitchesRowView[]) => {
  if (rows.length === group.rows.length) return group.counter;
  if (!group.counter.includes(COUNTER_SEPARATOR)) return String(rows.length);
  const members = rows.flatMap(rowMembers);
  return `${members.filter((member) => member.isOn).length}${COUNTER_SEPARATOR}${members.length}`;
};

const counterHintOf = (name: string, counter: string, labels: MapPanelLabels) => {
  const [on = '', total] = counter.split(COUNTER_SEPARATOR);
  return total == null ? fillLabel(labels.groupCountHint, { group: name, count: on }) : fillLabel(labels.groupHint, { group: name, on, total });
};

export const scopeGroups = (
  groups: SwitchesGroupView[],
  scope: string,
  openGroups: string[],
  labels: MapPanelLabels,
  belongs: (row: SwitchesRowView) => boolean,
): SwitchesGroupView[] =>
  groups.flatMap((group) => {
    const rows = group.rows.filter(belongs);
    if (!rows.length) return [];
    const counter = counterOf(group, rows);
    return [{ name: group.name, rows, counter, counterHint: counterHintOf(group.name, counter, labels), isOpen: openGroups.includes(groupKey(scope, group.name)) }];
  });
