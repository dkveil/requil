import { Icon, PopoverMenu } from '@shared/components';
import { useNewEntityMenu } from '../hooks/use-new-entity-menu';

type NewEntityButtonProps = { kinds: string[]; viewId: string; stateKey: string };

const MENU_LABEL = 'New entity';
const MULTI_LABEL = 'New…';

export const NewEntityButton = ({ kinds, viewId, stateKey }: NewEntityButtonProps) => {
  const { options, single, triggerRef, anchor, create, handleTrigger, closeMenu, returnFocus } = useNewEntityMenu({ kinds, viewId, stateKey });
  if (!options.length) return null;
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="bp-new-entity"
        data-kind={single?.kind}
        aria-haspopup={single ? undefined : 'menu'}
        aria-expanded={single ? undefined : !!anchor}
        onClick={handleTrigger}
      >
        <Icon name="plus" size={12} />
        <span>{single ? `New ${single.name}` : MULTI_LABEL}</span>
      </button>
      {anchor && (
        <PopoverMenu label={MENU_LABEL} anchor={anchor} triggerRef={triggerRef} onClose={closeMenu} onReturnFocus={returnFocus}>
          <h3>{MENU_LABEL}</h3>
          {options.map((option) => (
            <button key={option.kind} type="button" role="menuitem" data-kind={option.kind} onClick={() => create(option.kind)}>
              {option.name}
            </button>
          ))}
        </PopoverMenu>
      )}
    </>
  );
};
