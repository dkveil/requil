import { useState, type KeyboardEvent } from 'react';
import { Icon } from '@shared/components';

type TabGroupSectionProps = { groups: string[]; current: string | null; onMove: (group: string | null) => void; onNewGroup: () => void };

const EXPAND_KEY = 'ArrowRight';
const COLLAPSE_KEY = 'ArrowLeft';
const CHEVRON_SIZE_PX = 12;

export const TabGroupSection = ({ groups, current, onMove, onNewGroup }: TabGroupSectionProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const targets = groups.filter((group) => group !== current);
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== EXPAND_KEY && event.key !== COLLAPSE_KEY) return;
    event.preventDefault();
    setIsOpen(event.key === EXPAND_KEY);
  };
  return (
    <>
      <button type="button" role="menuitem" className="bp-menu-disclosure" data-bp-action="move-to-group" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} onKeyDown={handleKeyDown}>
        <span>Move to group</span>
        <Icon name="chevron-down" size={CHEVRON_SIZE_PX} />
      </button>
      {isOpen && (
        <div role="group" aria-label="Move to group" className="bp-menu-sub">
          {targets.map((group) => (
            <button key={group} type="button" role="menuitem" data-bp-move-to={group} onClick={() => onMove(group)}>
              <Icon name="folder" />
              <span>{group}</span>
            </button>
          ))}
          <button type="button" role="menuitem" data-bp-action="new-group" onClick={onNewGroup}>
            <Icon name="plus" />
            <span>New group…</span>
          </button>
          {current && (
            <button type="button" role="menuitem" data-bp-action="remove-from-group" onClick={() => onMove(null)}>
              <Icon name="minus" />
              <span>Remove from group</span>
            </button>
          )}
        </div>
      )}
    </>
  );
};
