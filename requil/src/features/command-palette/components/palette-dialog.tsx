import { createPortal } from 'react-dom';
import { ShortcutKeys } from '@features/shortcuts';
import { useModalFocus } from '@shared/lib/overlay';
import { useCommandPalette } from '../hooks/use-command-palette';
import { paletteOptionId } from '../model/palette-option-id';
import { PaletteOption } from './palette-option';
import '../command-palette.css';

const LIST_ID = 'bp-palette-list';

const resultsLabel = (count: number) => (count === 1 ? '1 result' : `${count} results`);

export const PaletteDialog = () => {
  const { query, setQuery, groups, items, active, close, runItem, setActiveIndex, handleKeyDown } = useCommandPalette();
  const dialogRef = useModalFocus<HTMLDivElement>(close);
  return createPortal(
    <div className="bp-palette-backdrop" onPointerDown={(event) => event.target === event.currentTarget && close()}>
      <div ref={dialogRef} className="bp-palette" role="dialog" aria-modal="true" aria-label="Search and commands" tabIndex={-1}>
        <input
          data-autofocus
          className="bp-palette-input"
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={LIST_ID}
          aria-autocomplete="list"
          aria-activedescendant={active ? paletteOptionId(active) : undefined}
          placeholder="Search entities, views, projects or commands…"
          spellCheck={false}
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div id={LIST_ID} className="bp-palette-list" role="listbox" aria-label="Results">
          {groups.map((group) => (
            <div key={group.id} role="group" aria-labelledby={`${LIST_ID}-${group.id}`} className="bp-palette-group">
              <h3 id={`${LIST_ID}-${group.id}`}>
                {group.title} <span>{group.items.length}</span>
              </h3>
              {group.items.map((item) => (
                <PaletteOption
                  key={item.id}
                  item={item}
                  query={query}
                  isActive={item === active}
                  onHover={() => setActiveIndex(items.indexOf(item))}
                  onRun={(asPage) => runItem(item, asPage)}
                />
              ))}
            </div>
          ))}
          {!items.length && <p className="bp-palette-empty">Nothing matches “{query.trim()}”. Try an id, a name or part of a description.</p>}
        </div>
        <footer className="bp-palette-footer">
          <span>
            <ShortcutKeys keys={[['↑'], ['↓']]} /> select
          </span>
          <span>
            <ShortcutKeys keys={[['Enter']]} /> open
          </span>
          {!!active?.runAlt && (
            <span>
              <ShortcutKeys keys={[['Shift', 'Enter']]} /> open page
            </span>
          )}
          <span>
            <ShortcutKeys keys={[['Esc']]} /> close
          </span>
          <span className="bp-palette-count" role="status">
            {resultsLabel(items.length)}
          </span>
        </footer>
      </div>
    </div>,
    document.body,
  );
};
