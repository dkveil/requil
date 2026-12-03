import { readPath, readStringList } from '@core/data';

import { choiceOptions, type SwitchContext, viewSwitch } from './switch-context';

export type SwitchState = { values: Record<string, boolean>; defaultsRev: number };

export type SavedSwitches = { switches?: Record<string, boolean>; defaultsRev?: number };

const applyDefaultChanges = (context: SwitchContext, state: SwitchState): SwitchState => {
  const changeConfig = context.config.defaultChanges;
  if (!changeConfig) return state;
  const values = { ...state.values };
  let { defaultsRev } = state;
  for (const change of context.defaultChanges) {
    const rev = Number(readPath(change.data, changeConfig.rev)) || 0;
    if (rev <= defaultsRev) continue;
    const anyOf = readPath(change.data, changeConfig.enableIfAny);
    const applies = !Array.isArray(anyOf) || readStringList(change.data, changeConfig.enableIfAny).some((id) => values[id]);
    if (applies) for (const id of readStringList(change.data, changeConfig.enable)) values[id] = true;
    defaultsRev = rev;
  }
  return { values, defaultsRev };
};

const ensureChoices = (context: SwitchContext, values: Record<string, boolean>) => {
  for (const choice of context.choices) {
    const options = choiceOptions(context, choice.id);
    const first = options[0];
    if (first && !options.some((option) => values[option.id])) values[first.id] = true;
  }
};

const normalizeRequires = (context: SwitchContext, values: Record<string, boolean>) => {
  let changed = true;
  while (changed) {
    changed = false;
    for (const entity of context.switches) {
      if (!values[entity.id]) continue;
      for (const required of viewSwitch(context, entity).requires) {
        if (values[required]) continue;
        values[required] = true;
        changed = true;
      }
    }
  }
};

export const restoreSwitches = (context: SwitchContext, saved: SavedSwitches): SwitchState => {
  const values = Object.fromEntries(
    context.switches.map((entity) => [entity.id, saved.switches?.[entity.id] ?? viewSwitch(context, entity).isDefault]),
  );
  const state = applyDefaultChanges(context, { values, defaultsRev: saved.defaultsRev || 0 });
  ensureChoices(context, state.values);
  normalizeRequires(context, state.values);
  return state;
};

type SetRun = { context: SwitchContext; values: Record<string, boolean>; visited: Set<string> };

const visitKey = (id: string, on: boolean) => `${on ? '+' : '-'}${id}`;

const setInPlace = (run: SetRun, id: string, on: boolean) => {
  const key = visitKey(id, on);
  if (run.visited.has(key)) return;
  run.visited.add(key);
  const { context, values } = run;
  values[id] = on;
  const entity = context.byId.get(id);
  if (!entity) return;
  const current = viewSwitch(context, entity);
  if (on) {
    for (const required of current.requires) setInPlace(run, required, true);
    if (!current.choice) return;
    for (const other of context.switches) {
      if (other.id !== id && viewSwitch(context, other).choice === current.choice) values[other.id] = false;
    }
    return;
  }
  for (const other of context.switches) {
    if (viewSwitch(context, other).requires.includes(id) && values[other.id]) setInPlace(run, other.id, false);
  }
};

export const setSwitch = (context: SwitchContext, state: SwitchState, id: string, on: boolean): SwitchState => {
  const values = { ...state.values };
  setInPlace({ context, values, visited: new Set() }, id, on);
  return { values, defaultsRev: state.defaultsRev };
};
