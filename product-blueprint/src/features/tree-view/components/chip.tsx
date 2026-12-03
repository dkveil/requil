import type { PointerEvent as ReactPointerEvent } from 'react';
import type { TemplateScope } from '@core/template';
import { useCanvas } from '@shared/components';
import { cn } from '@shared/lib/cn';
import type { TreeChipSection } from '@core/views/tree-view.schema';
import { readText } from '../model/read-value';
import { useTreeViewContext, type ChipTrigger } from './tree-view-context';

type ChipProps = { section: TreeChipSection; scope: TemplateScope; trigger: ChipTrigger };

const PRIMARY_BUTTON = 0;

export const Chip = ({ section, scope, trigger }: ChipProps) => {
  const { model, openLink } = useTreeViewContext();
  const canvas = useCanvas();
  const condition = model.conditionOf(scope.value);
  const className = cn('bp-src', !!condition && 'bp-feature');
  const content = (
    <>
      <i className="bp-dot" style={{ background: model.renderText(section.dot, scope) }} />
      <span>
        <b>{model.renderText(section.label, scope)}</b> {model.renderText(section.text, scope)}
      </span>
    </>
  );
  const { link } = section;
  const target = link ? readText(scope.value, link.field) : '';
  if (!link || !target) {
    return (
      <div className={className} data-feature={condition || undefined}>
        {content}
      </div>
    );
  }
  const handlePointerDown = (event: ReactPointerEvent) => {
    if (trigger !== 'press' || event.button !== PRIMARY_BUTTON) return;
    canvas.claimPointer(event);
    openLink(link, target);
  };
  const linkAttributes = { [`data-${link.attribute}`]: target };
  return (
    <button
      className={className}
      {...linkAttributes}
      data-feature={condition || undefined}
      onPointerDown={handlePointerDown}
      onClick={trigger === 'click' ? () => openLink(link, target) : undefined}
    >
      {content}
    </button>
  );
};
