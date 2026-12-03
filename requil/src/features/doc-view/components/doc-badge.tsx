import type { TemplateScope } from '@core/template';
import type { DocBadge as DocBadgeConfig } from '@core/views';
import type { DocRuntime } from '../model/doc-runtime';
import { toDomClass } from '../model/dom-names';
import { classFromValue, enumLabel, toText } from '../model/field-labels';

type DocBadgeProps = { badge: Omit<DocBadgeConfig, 'type'>; scope: TemplateScope; runtime: DocRuntime };

export const DocBadge = ({ badge, scope, runtime }: DocBadgeProps) => {
  const value = runtime.value(scope, badge.field);
  const label = badge.label === 'enum' ? enumLabel(runtime.fieldDef(scope, badge.field), value) : toText(value);
  return <i className={toDomClass(badge.className, classFromValue(badge, value))}>{label}</i>;
};
