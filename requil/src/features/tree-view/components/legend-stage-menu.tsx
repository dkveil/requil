import { useRef, useState } from 'react';
import { BuiltPromptItem, useBuiltPrompt } from '@features/concepts';
import { anchorBelow, Icon, PopoverMenu, type MenuAnchor } from '@shared/components';
import { focusIfConnected } from '@shared/lib/overlay';
import { useTreeViewContext } from './tree-view-context';

type LegendStageMenuProps = { conceptId: string; stageId: string; stageName: string };

export const LegendStageMenu = ({ conceptId, stageId, stageName }: LegendStageMenuProps) => {
  const { model } = useTreeViewContext();
  const { labels } = model.config;
  const prompt = useBuiltPrompt(conceptId, stageId);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  if (!prompt.canCopy) return null;
  const label = `${labels.stageActions} ${stageName}`;
  const close = () => setAnchor(null);
  const closeToTrigger = () => {
    setAnchor(null);
    focusIfConnected(triggerRef.current);
  };
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="bp-plan-stage-more"
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        aria-label={label}
        title={labels.builtPrompt}
        onClick={(event) => {
          const next = anchor ? null : anchorBelow(event.currentTarget);
          setAnchor(next);
        }}
      >
        <Icon name="more" size={13} />
      </button>
      {anchor && (
        <PopoverMenu label={label} anchor={anchor} triggerRef={triggerRef} onClose={close} onReturnFocus={closeToTrigger}>
          <BuiltPromptItem prompt={prompt} texts={{ label: labels.builtPrompt, hint: labels.builtPromptHint, copied: labels.copied }} />
        </PopoverMenu>
      )}
    </>
  );
};
