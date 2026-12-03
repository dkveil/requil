import type { CSSProperties } from 'react';
import type { TemplateScope } from '@core/template';
import { cn } from '@shared/lib/cn';
import { readText } from '../model/read-value';
import { ChipSections } from './chip-sections';
import { useTreeViewContext, type ChipTrigger } from './tree-view-context';

type EffectBlockProps = { scope: TemplateScope; trigger: ChipTrigger };

export const EffectBlock = ({ scope, trigger }: EffectBlockProps) => {
  const { model } = useTreeViewContext();
  const { effects } = model.config;
  if (!effects) return null;
  const group = effects.group ? model.groupOf(readText(scope.value, effects.group)) : null;
  const condition = model.conditionOf(scope.value);
  const style = group ? ({ '--app': group.color } as CSSProperties) : undefined;
  return (
    <div className={cn('bp-effect', !!condition && 'bp-feature')} data-feature={condition || undefined} style={style}>
      {group && <b className="bp-app">{group.name}</b>}
      <strong>{model.renderText(effects.name, scope)}</strong>
      <p>{model.renderText(effects.text, scope)}</p>
      <ChipSections scope={scope} trigger={trigger} />
    </div>
  );
};
