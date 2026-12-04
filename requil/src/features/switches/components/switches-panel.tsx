import { useFloatingPanel } from '@features/floating-panels';
import { useBodyClass } from '@shared/lib/use-body-class';
import { useReferenceMode } from '@shared/lib/theme';
import { useSwitchesPanel } from '../hooks/use-switches-panel';
import { FeatureList } from './feature-list';
import { SwitchGroup } from './switch-group';
import { SwitchesSummary } from './switches-summary';

const PANEL_OPEN_CLASS = 'bp-features-open';
const FEATURES_PANEL_ID = 'features';

export const SwitchesPanel = () => {
  const panel = useSwitchesPanel();
  useBodyClass(PANEL_OPEN_CLASS, !!panel?.isOpen);
  const { panelRef, handleProps } = useFloatingPanel(FEATURES_PANEL_ID);
  const toggle = useFloatingPanel(FEATURES_PANEL_ID);
  const isReference = useReferenceMode();
  if (!panel) return null;
  const { view, texts, isOpen, handlers } = panel;
  const { 'data-bp-drag-handle': toggleHandle, ...toggleDrag } = toggle.handleProps;
  return (
    <>
      <button
        id="bp-features-toggle"
        hidden={isOpen}
        ref={toggle.panelRef}
        onClick={() => handlers.handleSetOpen(true)}
        data-bp-drag-handle={isReference ? undefined : toggleHandle}
        {...toggleDrag}
      >
        {texts.title}
        <span id="bp-features-count">{view.enabledCount ? String(view.enabledCount) : ''}</span>
      </button>
      <aside id="bp-features" hidden={!isOpen} ref={panelRef}>
        <header {...handleProps}>
          <h1>{texts.title}</h1>
          <button id="bp-features-close" title={texts.close.title} aria-label={texts.close.label} onClick={() => handlers.handleSetOpen(false)}>
            ×
          </button>
        </header>
        <FeatureList onHover={handlers.handleHover}>
          {view.groups.map((group) => (
            <SwitchGroup key={group.name} group={group} detailsText={texts.details} handlers={handlers} />
          ))}
        </FeatureList>
        <SwitchesSummary view={view} texts={texts} handlers={handlers} />
      </aside>
    </>
  );
};
