import type { PaletteItem } from '../model/palette-item.types';
import { paletteOptionId } from '../model/palette-option-id';
import { HighlightText } from './highlight-text';

type PaletteOptionProps = {
  item: PaletteItem;
  query: string;
  isActive: boolean;
  onHover: () => void;
  onRun: (asPage: boolean) => void;
};

export const PaletteOption = ({ item, query, isActive, onHover, onRun }: PaletteOptionProps) => (
  <div
    id={paletteOptionId(item)}
    role="option"
    aria-selected={isActive}
    className="bp-palette-option"
    data-bp-palette-item={item.id}
    onMouseMove={() => !isActive && onHover()}
    onClick={(event) => onRun(event.shiftKey)}
  >
    <span className="bp-palette-text">
      <b>
        <HighlightText text={item.title} query={query} />
      </b>
      {!!item.detail && <small>{item.detail}</small>}
    </span>
    {!!item.meta && <i>{item.meta}</i>}
  </div>
);
