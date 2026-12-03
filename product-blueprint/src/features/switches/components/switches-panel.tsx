import type { MouseEvent } from 'react';

import { useBodyClass } from '../hooks/use-body-class';
import { useSwitchesPanel } from '../hooks/use-switches-panel';
import { SwitchGroup } from './switch-group';
import { SwitchesSummary } from './switches-summary';

const PANEL_OPEN_CLASS = 'bp-features-open';

const hoveredId = (event: MouseEvent<HTMLElement>): string | null => {
  const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-feature]') : null;
  return target?.dataset.feature ?? null;
};

export const SwitchesPanel = () => {
  const panel = useSwitchesPanel();
  useBodyClass(PANEL_OPEN_CLASS, !!panel?.isOpen);
  if (!panel) return null;
  const { view, texts, isOpen, handlers } = panel;
  return (
    <>
      <button id="bp-features-toggle" hidden={isOpen} onClick={() => handlers.handleSetOpen(true)}>
        {texts.title}
        <span id="bp-features-count">{view.enabledCount ? String(view.enabledCount) : ''}</span>
      </button>
      <aside id="bp-features" hidden={!isOpen}>
        <header>
          <h1>{texts.title}</h1>
          <button id="bp-features-close" title={texts.close.title} aria-label={texts.close.label} onClick={() => handlers.handleSetOpen(false)}>
            ×
          </button>
        </header>
        <div id="bp-feature-list" onMouseOver={(event) => handlers.handleHover(hoveredId(event))} onMouseLeave={() => handlers.handleHover(null)}>
          {view.groups.map((group) => (
            <SwitchGroup key={group.name} group={group} detailsText={texts.details} handlers={handlers} />
          ))}
        </div>
        <SwitchesSummary view={view} texts={texts} handlers={handlers} />
      </aside>
    </>
  );
};
