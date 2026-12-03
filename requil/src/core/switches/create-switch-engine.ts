import { type SwitchImpact, switchImpact } from '@core/impact';
import type { Bundle, Entity, Finding } from '@core/model';

import { costLabel, type SwitchCost, switchCost } from './cost';
import { computeEffective, type EffectiveByKind, type EffectiveEntity, enabledSwitches } from './effective';
import { isPresent } from './is-present';
import { loadSwitchesConfig } from './load-switches-config';
import { decisionsFor, type OpenQuestions, openCountFor, openQuestions, openTotal } from './open-questions';
import { balanceLabel, buildPanel, type PanelModel } from './panel';
import { choiceName, createSwitchContext, type SwitchContext, type SwitchView, viewSwitch } from './switch-context';
import { restoreSwitches, type SavedSwitches, setSwitch, type SwitchState } from './switch-state';
import type { SwitchesConfig } from './switches-config.schema';

export type SwitchCostResult = { counts: SwitchCost; label: string };

export type SwitchEngine = {
  enabled: boolean;
  config: SwitchesConfig | null;
  findings: Finding[];
  restore: (saved: SavedSwitches) => SwitchState;
  set: (state: SwitchState, id: string, on: boolean) => SwitchState;
  isOn: (state: SwitchState, item: unknown) => boolean;
  switches: () => SwitchView[];
  switchView: (id: string) => SwitchView | null;
  choiceName: (choiceId: string) => string;
  enabledIds: (state: SwitchState) => string[];
  effective: (state: SwitchState, kind: string) => EffectiveEntity[];
  effectiveAll: (state: SwitchState) => EffectiveByKind;
  cost: (id: string) => SwitchCostResult;
  balance: (state: SwitchState) => string;
  decisionsFor: (id: string) => Entity[];
  openCount: (id: string) => number;
  openTotal: () => number;
  openQuestions: () => OpenQuestions;
  panel: (state: SwitchState) => PanelModel;
  impact: (id: string) => SwitchImpact;
};

const plainEntities = (bundle: Bundle, kind: string): EffectiveEntity[] =>
  (bundle.entities[kind] ?? []).map((entity) => ({ id: entity.id, kind, data: entity.data, entity, lists: {} }));

const EMPTY_COST: SwitchCostResult = { counts: {}, label: '' };

const createDisabledEngine = (bundle: Bundle, findings: Finding[]): SwitchEngine => ({
  enabled: false,
  config: null,
  findings,
  restore: (saved) => ({ values: { ...saved.switches }, defaultsRev: saved.defaultsRev || 0 }),
  set: (state, id, on) => ({ values: { ...state.values, [id]: on }, defaultsRev: state.defaultsRev }),
  isOn: () => true,
  switches: () => [],
  switchView: () => null,
  choiceName: (choiceId) => choiceId,
  enabledIds: () => [],
  effective: (_state, kind) => plainEntities(bundle, kind),
  effectiveAll: () => Object.fromEntries(Object.keys(bundle.entities).map((kind) => [kind, plainEntities(bundle, kind)])),
  cost: () => EMPTY_COST,
  balance: () => '',
  decisionsFor: () => [],
  openCount: () => 0,
  openTotal: () => 0,
  openQuestions: () => ({ foundation: [], groups: [], total: 0 }),
  panel: () => ({ groups: [], enabledCount: 0, balance: '', openTotal: 0 }),
  impact: () => ({ groups: [] }),
});

const createActiveEngine = (context: SwitchContext, findings: Finding[]): SwitchEngine => {
  const { bundle, config } = context;
  const effectiveCache = new WeakMap<SwitchState, EffectiveByKind>();
  const effectiveAll = (state: SwitchState) => {
    const cached = effectiveCache.get(state);
    if (cached) return cached;
    const computed = computeEffective(context, state);
    effectiveCache.set(state, computed);
    return computed;
  };
  const withSwitch = <T>(id: string, fallback: T, read: (entity: Entity) => T): T => {
    const entity = context.byId.get(id);
    return entity ? read(entity) : fallback;
  };
  return {
    enabled: true,
    config,
    findings,
    restore: (saved) => restoreSwitches(context, saved),
    set: (state, id, on) => setSwitch(context, state, id, on),
    isOn: (state, item) => isPresent(bundle.conditions, state, item),
    switches: () => context.switches.map((entity) => viewSwitch(context, entity)),
    switchView: (id) => withSwitch<SwitchView | null>(id, null, (entity) => viewSwitch(context, entity)),
    choiceName: (choiceId) => choiceName(context, choiceId),
    enabledIds: (state) => enabledSwitches(context, state).map((entity) => entity.id),
    effective: (state, kind) => effectiveAll(state)[kind] ?? plainEntities(bundle, kind),
    effectiveAll,
    cost: (id) =>
      withSwitch(id, EMPTY_COST, (entity) => {
        const counts = switchCost(context, entity);
        return { counts, label: costLabel(context, counts) };
      }),
    balance: (state) => balanceLabel(context, state),
    decisionsFor: (id) => decisionsFor(context, id),
    openCount: (id) => withSwitch(id, 0, (entity) => openCountFor(context, entity)),
    openTotal: () => openTotal(context),
    openQuestions: () => openQuestions(context),
    panel: (state) => buildPanel(context, state),
    impact: (id) =>
      withSwitch(id, { groups: [] }, (entity) => switchImpact({ bundle, config, conditions: bundle.conditions, switchEntity: entity })),
  };
};

export const createSwitchEngine = (bundle: Bundle): SwitchEngine => {
  const { config, findings } = loadSwitchesConfig(bundle);
  if (!config) return createDisabledEngine(bundle, findings);
  return createActiveEngine(createSwitchContext(bundle, config), findings);
};
