import type { Bundle } from '@core/model';
import type { PanelChoiceOption, PanelRow, SwitchEngine, SwitchState } from '@core/switches';
import { render } from '@core/template';
import type { DetailsTarget } from '@entities/project';
import type { SwitchesPanelConfig } from '@core/views';
import { isSameEntity } from '@features/details';

const DEFAULT_BADGE = '{count}';

type RowBase = { id: string; cost: string; badge: string; detailsLabel: string; isOpen: boolean };

export type SwitchRowView = RowBase & { type: 'switch'; name: string; isOn: boolean };

export type ChoiceRowView = RowBase & { type: 'choice'; name: string; options: PanelChoiceOption[] };

export type SwitchesRowView = SwitchRowView | ChoiceRowView;

export type SwitchesGroupView = { name: string; counter: string; counterHint?: string; isOpen: boolean; rows: SwitchesRowView[] };

export type SwitchesView = {
  groups: SwitchesGroupView[];
  enabledCount: number;
  balance: string;
  openTotal: number;
  hasOpenQuestions: boolean;
};

type BuildSwitchesViewParams = {
  bundle: Bundle;
  engine: SwitchEngine;
  switchState: SwitchState;
  details: DetailsTarget;
  openGroups: string[];
  texts: SwitchesPanelConfig;
};

const fill = (bundle: Bundle, template: string | string[], value: Record<string, unknown>): string =>
  render(template, { bundle, scope: { value } });

const toRowView = (params: BuildSwitchesViewParams, row: PanelRow): SwitchesRowView => {
  const { bundle, engine, details, texts } = params;
  const switchKind = engine.config?.kind ?? null;
  const id = row.type === 'switch' ? row.id : row.activeId;
  const detailsName = row.type === 'switch' ? row.name : row.activeName;
  const badgeTemplate = engine.config?.open?.labels.badge ?? DEFAULT_BADGE;
  const base: RowBase = {
    id,
    cost: row.cost,
    badge: row.openCount ? fill(bundle, badgeTemplate, { count: row.openCount }) : '',
    detailsLabel: fill(bundle, texts.detailsLabel, { name: detailsName }),
    isOpen: isSameEntity(details, switchKind, id),
  };
  if (row.type === 'switch') return { ...base, type: 'switch', name: row.name, isOn: row.on };
  return { ...base, type: 'choice', name: row.name, options: row.options };
};

export const buildSwitchesView = (params: BuildSwitchesViewParams): SwitchesView => {
  const panel = params.engine.panel(params.switchState);
  return {
    groups: panel.groups.map((group) => ({
      name: group.name,
      counter: group.counter,
      isOpen: params.openGroups.includes(group.name),
      rows: group.rows.map((row) => toRowView(params, row)),
    })),
    enabledCount: panel.enabledCount,
    balance: panel.balance,
    openTotal: panel.openTotal,
    hasOpenQuestions: !!params.engine.config?.open,
  };
};
