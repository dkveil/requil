import type { Bundle, ConditionKeys, Entity } from '@core/model';
import type { SwitchesConfig } from '@core/switches/switches-config.schema';

export type ImpactTarget = { kind: string; id: string };

export type ImpactLine = { text: string; target?: ImpactTarget };

export type ImpactGroup = { id: string; title: string; lines: ImpactLine[] };

export type SwitchImpact = { groups: ImpactGroup[] };

export type ImpactInput = {
  bundle: Bundle;
  config: SwitchesConfig;
  conditions: ConditionKeys;
  switchEntity: Entity;
};

export type ImpactCollector = (groupId: string, text: string, target?: ImpactTarget) => void;
