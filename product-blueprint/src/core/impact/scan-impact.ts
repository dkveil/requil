import { defAtPath, isRecord, itemDef, readList } from '@core/data';
import type { Bundle, ConditionKeys } from '@core/model';
import type { ImpactRule, ImpactScan } from '@core/switches/switches-config.schema';
import { entityScope, render, type TemplateScope } from '@core/template';

import { depthFirstEntities } from './entity-order';
import type { ImpactCollector, ImpactInput, ImpactTarget } from './impact.types';

type RuleInput = {
  bundle: Bundle;
  conditions: ConditionKeys;
  switchId: string;
  target: ImpactTarget;
  collect: ImpactCollector;
};

const childScopes = (scope: TemplateScope, path: string): TemplateScope[] => {
  const def = itemDef(defAtPath(scope.def, path));
  return readList(scope.value, path).map((value) => ({ value, def, parent: scope }));
};

const checkScope = (input: RuleInput, rule: ImpactRule, scope: TemplateScope) => {
  if (!isRecord(scope.value)) return;
  const context = { bundle: input.bundle, scope };
  if (rule.when && scope.value[input.conditions.when] === input.switchId) {
    input.collect(rule.group, render(rule.when, context), input.target);
  }
  if (rule.unless && scope.value[input.conditions.unless] === input.switchId) {
    input.collect(rule.group, render(rule.unless, context), input.target);
  }
};

const applyRule = (input: RuleInput, rule: ImpactRule, scope: TemplateScope) => {
  if (!rule.items) {
    checkScope(input, rule, scope);
    return;
  }
  const paths = Array.isArray(rule.items) ? rule.items : [rule.items];
  for (const itemScope of paths.flatMap((path) => childScopes(scope, path))) checkScope(input, rule, itemScope);
};

export const scanImpact = ({ bundle, conditions, switchEntity }: ImpactInput, scan: ImpactScan, collect: ImpactCollector) => {
  for (const entity of depthFirstEntities(bundle, scan.kind)) {
    if (scan.skipIf && entity.data[scan.skipIf]) continue;
    const root = entityScope(bundle, entity);
    const scopes = [root, ...scan.scopes.flatMap((path) => childScopes(root, path))];
    const input: RuleInput = { bundle, conditions, switchId: switchEntity.id, target: { kind: scan.kind, id: entity.id }, collect };
    for (const scope of scopes) for (const rule of scan.rules) applyRule(input, rule, scope);
  }
};
