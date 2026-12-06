import { Fragment } from 'react';
import { FeatureList, SwitchesSummary } from '@features/switches';
import type { DragHandleProps } from '@shared/lib/draggable-panel';
import { useConceptOverlay } from '../hooks/use-concept-overlay';
import type { ConceptsPanelModel } from '../hooks/use-concepts-panel';
import { LOOSE_SCOPE } from '../model/concept-keys';
import { BaselineRow } from './baseline-row';
import { ConceptOverlays } from './concept-overlays';
import { ConceptSection } from './concept-section';
import { LooseSection } from './loose-section';

type ConceptsPanelProps = { title: string; panel: ConceptsPanelModel; dragHandleProps: DragHandleProps };

const COLLAPSE_LABEL = 'Collapse the map panel';

export const ConceptsPanel = ({ title, panel, dragHandleProps }: ConceptsPanelProps) => {
  const overlays = useConceptOverlay();
  const { view, texts, handlers } = panel;
  const { overlay } = overlays;
  const openMenuId = overlay?.name === 'menu' ? overlay.conceptId : null;
  const openStageMenu = (conceptId: string) => (overlay?.name === 'stage-menu' && overlay.conceptId === conceptId ? overlay.stageId : null);
  return (
    <section id="bp-concepts" aria-labelledby="bp-concepts-title">
      <header {...dragHandleProps}>
        <h1 id="bp-concepts-title">{title}</h1>
        <button id="bp-sidebar-close" title={COLLAPSE_LABEL} aria-label={COLLAPSE_LABEL} onClick={() => handlers.handleSetOpen(false)}>
          ×
        </button>
      </header>
      <BaselineRow isBaselineOnly={view.isBaselineOnly} built={view.built} onToggle={panel.handleToggleBaseline} />
      <FeatureList onHover={handlers.handleHover}>
        {view.blocks.map((block) => (
          <Fragment key={block.heading}>
            {block.heading ? <h3 className="bp-concept-heading">{block.heading}</h3> : null}
            {block.concepts.map((concept) => (
              <ConceptSection
                key={concept.id}
                concept={concept}
                detailsText={texts.details}
                handlersFor={panel.scopedHandlers}
                isMenuOpen={openMenuId === concept.id}
                openStageMenu={openStageMenu(concept.id)}
                onSetExpanded={(isExpanded) => panel.handleSetExpanded(concept.id, isExpanded)}
                onSetOn={(isOn) => panel.handleSetConceptOn(concept.id, isOn)}
                onToggleMenu={(trigger) => overlays.toggleMenu(concept.id, trigger)}
                onShowStage={(stageId) => panel.handleShowStage(concept.id, stageId)}
                onToggleStageMenu={(stageId, trigger) => overlays.toggleStageMenu(concept.id, stageId, trigger)}
              />
            ))}
          </Fragment>
        ))}
        {view.loose ? (
          <LooseSection loose={view.loose} detailsText={texts.details} handlers={panel.scopedHandlers(LOOSE_SCOPE)} onCreate={overlays.startCreate} />
        ) : null}
      </FeatureList>
      <SwitchesSummary view={panel.summary} texts={texts} handlers={handlers} />
      <ConceptOverlays view={view} overlays={overlays} onCreated={(conceptId) => panel.handleSetExpanded(conceptId, true)} />
    </section>
  );
};
