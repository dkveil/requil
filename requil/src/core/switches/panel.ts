import type { Entity } from '@core/model';

import { costLabel, sumCosts, switchCost } from './cost';
import { enabledSwitches } from './effective';
import { openCountFor, openTotal } from './open-questions';
import { choiceName, choiceOptions, type SwitchContext, viewSwitch } from './switch-context';
import type { SwitchState } from './switch-state';

export type PanelSwitchRow = { type: 'switch'; id: string; name: string; on: boolean; cost: string; openCount: number };

export type PanelChoiceOption = { id: string; label: string; on: boolean; isActive: boolean };

export type PanelChoiceRow = {
  type: 'choice';
  choice: string;
  name: string;
  activeId: string;
  activeName: string;
  options: PanelChoiceOption[];
  cost: string;
  openCount: number;
};

export type PanelRow = PanelSwitchRow | PanelChoiceRow;

export type PanelGroup = { name: string; rows: PanelRow[]; enabled: number; total: number; counter: string };

export type PanelModel = { groups: PanelGroup[]; enabledCount: number; balance: string; openTotal: number };

const switchRow = (context: SwitchContext, state: SwitchState, entity: Entity): PanelSwitchRow => ({
  type: 'switch',
  id: entity.id,
  name: viewSwitch(context, entity).name,
  on: !!state.values[entity.id],
  cost: costLabel(context, switchCost(context, entity)),
  openCount: openCountFor(context, entity),
});

const choiceRow = (context: SwitchContext, state: SwitchState, choice: string): PanelChoiceRow | null => {
  const options = choiceOptions(context, choice);
  const active = options.find((option) => state.values[option.id]) ?? options[0];
  if (!active) return null;
  return {
    type: 'choice',
    choice,
    name: choiceName(context, choice),
    activeId: active.id,
    activeName: viewSwitch(context, active).name,
    options: options.map((option) => {
      const view = viewSwitch(context, option);
      return { id: option.id, label: view.short || view.name, on: !!state.values[option.id], isActive: option === active };
    }),
    cost: costLabel(context, switchCost(context, active)),
    openCount: openCountFor(context, active),
  };
};

const groupRows = (context: SwitchContext, state: SwitchState, members: Entity[]): PanelRow[] => {
  const seen = new Set<string>();
  const rows: PanelRow[] = [];
  for (const entity of members) {
    const { choice } = viewSwitch(context, entity);
    if (!choice) {
      rows.push(switchRow(context, state, entity));
      continue;
    }
    if (seen.has(choice)) continue;
    seen.add(choice);
    const row = choiceRow(context, state, choice);
    if (row) rows.push(row);
  }
  return rows;
};

const groupCounter = (context: SwitchContext, members: Entity[], enabled: number): string => {
  const isChoiceGroup =
    context.config.panel.groupCounter === 'auto' && members.every((entity) => !!viewSwitch(context, entity).choice);
  if (!isChoiceGroup) return `${enabled}/${members.length}`;
  return String(new Set(members.map((entity) => viewSwitch(context, entity).choice || entity.id)).size);
};

export const balanceLabel = (context: SwitchContext, state: SwitchState): string => {
  const enabled = enabledSwitches(context, state);
  if (!enabled.length) return context.config.cost.nothingEnabled;
  return costLabel(context, sumCosts(context, enabled.map((entity) => switchCost(context, entity))));
};

export const buildPanel = (context: SwitchContext, state: SwitchState): PanelModel => {
  const names = [...new Set(context.switches.map((entity) => viewSwitch(context, entity).group))];
  const groups = names.map((name) => {
    const members = context.switches.filter((entity) => viewSwitch(context, entity).group === name);
    const enabled = members.filter((entity) => state.values[entity.id]).length;
    return { name, rows: groupRows(context, state, members), enabled, total: members.length, counter: groupCounter(context, members, enabled) };
  });
  return {
    groups,
    enabledCount: enabledSwitches(context, state).length,
    balance: balanceLabel(context, state),
    openTotal: openTotal(context),
  };
};
