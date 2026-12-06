import type { RefObject } from 'react';
import { PopoverMenu, type MenuAnchor } from '@shared/components';
import { cn } from '@shared/lib/cn';
import { useBuiltPrompt } from '../hooks/use-built-prompt';
import { useStageMenu } from '../hooks/use-stage-menu';
import type { StagePartView } from '../model/build-stage-parts';
import { BUILT_PROMPT_TEXTS } from '../model/built-prompt-texts';
import { BuiltPromptItem } from './built-prompt-item';

type StageMenuProps = {
  conceptId: string;
  stage: StagePartView;
  anchor: MenuAnchor;
  triggerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  onReturnFocus: () => void;
};

export const StageMenu = ({ conceptId, stage, anchor, triggerRef, onClose, onReturnFocus }: StageMenuProps) => {
  const menu = useStageMenu(conceptId, stage);
  const prompt = useBuiltPrompt(conceptId, stage.id ?? '');
  return (
    <PopoverMenu label={`Stage ${stage.name}`} anchor={anchor} triggerRef={triggerRef} onClose={onClose} onReturnFocus={onReturnFocus}>
      <button type="button" role="menuitem" data-bp-action="copy-stage-brief" onClick={menu.handleCopyBrief}>
        <span aria-live="polite">{menu.briefLabel}</span>
        <small className={cn(menu.hasBriefError && 'bp-menu-error')}>{menu.briefHint}</small>
      </button>
      <BuiltPromptItem prompt={prompt} texts={BUILT_PROMPT_TEXTS} />
      <button type="button" role="menuitem" data-bp-action="copy-stage-address" onClick={menu.handleCopyAddress}>
        <span aria-live="polite">{menu.addressLabel}</span>
        <small>{stage.address}</small>
      </button>
    </PopoverMenu>
  );
};
