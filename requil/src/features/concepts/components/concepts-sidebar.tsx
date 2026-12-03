import { useBodyClass } from '@shared/lib/use-body-class';
import { useConceptsPanel } from '../hooks/use-concepts-panel';
import { ConceptColors } from './concept-colors';
import { ConceptsPanel } from './concepts-panel';
import '../concepts.css';

const SIDEBAR_CLASS = 'bp-sidebar-on';
const SIDEBAR_OPEN_CLASS = 'bp-sidebar-open';
const PANEL_TITLE = 'Map';

export const ConceptsSidebar = () => {
  const panel = useConceptsPanel();
  useBodyClass(SIDEBAR_CLASS, !!panel);
  useBodyClass(SIDEBAR_OPEN_CLASS, !!panel?.isOpen);
  if (!panel) return null;
  const { summary, handlers } = panel;
  return (
    <>
      <ConceptColors css={panel.colorCss} />
      <aside id="bp-sidebar">
        {panel.isOpen ? (
          <ConceptsPanel title={PANEL_TITLE} panel={panel} />
        ) : (
          <button id="bp-sidebar-toggle" aria-expanded={false} onClick={() => handlers.handleSetOpen(true)}>
            {PANEL_TITLE}
            <span>{summary.enabledCount ? String(summary.enabledCount) : ''}</span>
          </button>
        )}
      </aside>
    </>
  );
};
