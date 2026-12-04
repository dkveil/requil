import { useCallback } from 'react';
import { useFloatingPanel } from '@features/floating-panels';
import { useBodyClass } from '@shared/lib/use-body-class';
import { useRevealConcept } from '../hooks/use-concept-reveal';
import { useConceptsPanel } from '../hooks/use-concepts-panel';
import { ConceptColors } from './concept-colors';
import { ConceptsPanel } from './concepts-panel';
import '../concepts.css';

const SIDEBAR_CLASS = 'bp-sidebar-on';
const SIDEBAR_OPEN_CLASS = 'bp-sidebar-open';
const PANEL_TITLE = 'Map';
const SIDEBAR_PANEL_ID = 'sidebar';

export const ConceptsSidebar = () => {
  const panel = useConceptsPanel();
  const { panelRef, handleProps } = useFloatingPanel(SIDEBAR_PANEL_ID);
  useBodyClass(SIDEBAR_CLASS, !!panel);
  useBodyClass(SIDEBAR_OPEN_CLASS, !!panel?.isOpen);
  const handleSetExpanded = panel?.handleSetExpanded;
  useRevealConcept(useCallback((conceptId: string) => handleSetExpanded?.(conceptId, true), [handleSetExpanded]));
  if (!panel) return null;
  const { summary, handlers } = panel;
  return (
    <>
      <ConceptColors css={panel.colorCss} />
      <aside id="bp-sidebar" ref={panelRef}>
        {panel.isOpen ? (
          <ConceptsPanel title={PANEL_TITLE} panel={panel} dragHandleProps={handleProps} />
        ) : (
          <button id="bp-sidebar-toggle" aria-expanded={false} onClick={() => handlers.handleSetOpen(true)} {...handleProps}>
            {PANEL_TITLE}
            <span>{summary.enabledCount ? String(summary.enabledCount) : ''}</span>
          </button>
        )}
      </aside>
    </>
  );
};
