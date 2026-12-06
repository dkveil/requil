import type { RefObject } from 'react';
import { fillLabel, type MapPanelLabels } from '@core/views';
import { PopoverMenu, type MenuAnchor } from '@shared/components';
import { cn } from '@shared/lib/cn';
import { useBuiltPrompt } from '../hooks/use-built-prompt';
import { useStageMenu } from '../hooks/use-stage-menu';
import type { StagePartView } from '../model/build-stage-parts';
import { BuiltPromptItem } from './built-prompt-item';

type StageMenuProps = {
  conceptId: string;
  stage: StagePartView;
  labels: MapPanelLabels;
  anchor: MenuAnchor;
  triggerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  onReturnFocus: () => void;
};

export const StageMenu = ({ conceptId, stage, labels, anchor, triggerRef, onClose, onReturnFocus }: StageMenuProps) => {
  const menu = useStageMenu(conceptId, stage, labels);
  const prompt = useBuiltPrompt(conceptId, stage.id ?? '');
  return (
    <PopoverMenu label={fillLabel(labels.stageActions, { stage: stage.name })} anchor={anchor} triggerRef={triggerRef} onClose={onClose} onReturnFocus={onReturnFocus}>
      <button type="button" role="menuitem" data-bp-action="copy-stage-brief" onClick={menu.handleCopyBrief}>
        <span aria-live="polite">{menu.briefLabel}</span>
        <small className={cn(menu.hasBriefError && 'bp-menu-error')}>{menu.briefHint}</small>
      </button>
      <BuiltPromptItem prompt={prompt} texts={{ label: labels.builtPrompt, hint: labels.builtPromptHint, copied: labels.copied }} />
      <button type="button" role="menuitem" data-bp-action="copy-stage-address" onClick={menu.handleCopyAddress}>
        <span aria-live="polite">{menu.addressLabel}</span>
        <small>{stage.address}</small>
      </button>
    </PopoverMenu>
  );
};
