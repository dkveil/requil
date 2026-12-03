import { itemDef, resolveValue, type TemplateScope } from '@core/template';
import type { CardItem, CardTemplateScope } from '@shared/lib/html-card';
import { originProps } from './graph-classes';
import type { GraphEnv, GraphItem, GraphNode } from './graph-model.types';
import { nodeScope, renderText } from './node-text';

export type HtmlCardScope = { root: TemplateScope; adapter: CardTemplateScope<TemplateScope> };

const isPresentValue = (value: unknown) => {
  if (value == null || value === '' || value === false) return false;
  return !Array.isArray(value) || value.length > 0;
};

export const htmlCardScope = (env: GraphEnv, node: GraphNode): HtmlCardScope => {
  const { bundle, engine, switchState, litSwitch } = env;
  const base = nodeScope(bundle, node);
  const root: TemplateScope = { ...base, vars: { ...base.vars, kind: node.kind, kindName: bundle.kinds[node.kind]?.name ?? node.kind } };
  const toItem = (parent: TemplateScope, def: TemplateScope['def'], item: GraphItem): CardItem<TemplateScope> => {
    const origin = originProps(item, litSwitch);
    return { scope: { value: item.value, def, parent, vars: { item: item.value } }, className: origin.className, feature: origin['data-feature'] };
  };
  const items = (scope: TemplateScope, path: string) => {
    const resolved = resolveValue(bundle, scope, path);
    const tracked = scope === root ? node.lists[path] : undefined;
    const values = tracked ?? (Array.isArray(resolved.value) ? resolved.value.map((value) => ({ value })) : []);
    return values.filter((item) => engine.isOn(switchState, item.value)).map((item) => toItem(scope, itemDef(resolved.def), item));
  };
  return {
    root,
    adapter: {
      fill: (scope, text) => renderText(bundle, scope, text),
      items,
      isPresent: (scope, path) => isPresentValue(resolveValue(bundle, scope, path).value),
    },
  };
};
