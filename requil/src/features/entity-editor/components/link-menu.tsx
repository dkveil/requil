import { createPortal } from 'react-dom';
import type { CaretPoint } from '@shared/lib/caret-coordinates';
import { optionDomId } from '../hooks/use-link-autocomplete';
import { groupLinkTargets, type LinkTarget } from '../model/link-targets';

type LinkMenuProps = {
  listId: string;
  anchor: CaretPoint;
  matches: LinkTarget[];
  active: number;
  onHover: (index: number) => void;
  onPick: (target: LinkTarget) => void;
};

const MENU_GAP_PX = 4;
const MENU_HEIGHT_PX = 280;
const MENU_WIDTH_PX = 340;
const VIEWPORT_MARGIN_PX = 12;
const MENU_LABEL = 'Link targets';

const placement = (anchor: CaretPoint) => {
  const below = anchor.top + anchor.height + MENU_GAP_PX;
  const isAbove = below + MENU_HEIGHT_PX > window.innerHeight - VIEWPORT_MARGIN_PX && anchor.top > MENU_HEIGHT_PX;
  const left = Math.max(VIEWPORT_MARGIN_PX, Math.min(anchor.left, window.innerWidth - MENU_WIDTH_PX - VIEWPORT_MARGIN_PX));
  return { isAbove, style: { left, top: isAbove ? anchor.top - MENU_GAP_PX : below } };
};

export const LinkMenu = ({ listId, anchor, matches, active, onHover, onPick }: LinkMenuProps) => {
  const { isAbove, style } = placement(anchor);
  const groups = groupLinkTargets(matches);
  return createPortal(
    <div id={listId} className="bp-menu bp-link-menu" role="listbox" aria-label={MENU_LABEL} style={style} data-placement={isAbove ? 'above' : 'below'}>
      {groups.map((group) => (
        <div key={group.group} role="group" aria-label={group.group}>
          <h3>{group.group}</h3>
          {group.items.map((target) => {
            const position = matches.indexOf(target);
            return (
              <div
                key={target.key}
                id={optionDomId(listId, position)}
                role="option"
                aria-selected={position === active}
                className="bp-link-option"
                data-link={target.link}
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => position !== active && onHover(position)}
                onClick={() => onPick(target)}
              >
                <b>{target.title}</b>
                <code>{target.link}</code>
              </div>
            );
          })}
        </div>
      ))}
    </div>,
    document.body,
  );
};
