import { readString, readStringList } from '@core/data';
import type { Bundle, Entity } from '@core/model';

import type { SwitchesConfig } from './switches-config.schema';

export type SwitchContext = {
  bundle: Bundle;
  config: SwitchesConfig;
  switches: Entity[];
  byId: Map<string, Entity>;
  choices: Entity[];
  defaultChanges: Entity[];
};

export type SwitchView = {
  id: string;
  name: string;
  short: string;
  group: string;
  choice: string;
  requires: string[];
  isDefault: boolean;
};

export const createSwitchContext = (bundle: Bundle, config: SwitchesConfig): SwitchContext => {
  const switches = bundle.entities[config.kind] ?? [];
  return {
    bundle,
    config,
    switches,
    byId: new Map(switches.map((entity) => [entity.id, entity])),
    choices: config.choices ? (bundle.entities[config.choices.kind] ?? []) : [],
    defaultChanges: config.defaultChanges ? (bundle.entities[config.defaultChanges.kind] ?? []) : [],
  };
};

export const viewSwitch = (context: SwitchContext, entity: Entity): SwitchView => {
  const { fields } = context.config;
  return {
    id: entity.id,
    name: readString(entity.data, fields.name),
    short: readString(entity.data, fields.short),
    group: readString(entity.data, fields.group),
    choice: readString(entity.data, fields.choice),
    requires: readStringList(entity.data, fields.requires),
    isDefault: !!entity.data[fields.default],
  };
};

export const choiceName = (context: SwitchContext, choiceId: string): string => {
  const choice = context.choices.find((entity) => entity.id === choiceId);
  return choice && context.config.choices ? readString(choice.data, context.config.choices.name) : choiceId;
};

export const choiceOptions = (context: SwitchContext, choiceId: string): Entity[] =>
  context.switches.filter((entity) => viewSwitch(context, entity).choice === choiceId);
