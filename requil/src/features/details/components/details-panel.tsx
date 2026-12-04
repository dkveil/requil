import { useFloatingPanel } from '@features/floating-panels';
import { LinkFieldsEditor } from '@features/link-fields';
import { Icon } from '@shared/components';
import { useDetailsPanel } from '../hooks/use-details-panel';
import { DetailsBlock } from './details-block';
import type { DetailsActions } from './details-link';
import '../details-panel.css';

const DETAILS_PANEL_ID = 'details';
const OPEN_PAGE_LABEL = 'Open page';

export const DetailsPanel = () => {
  const { model, isVisible, brokenLinkTitle, handleClose, handleShowDetails, handleGo, handleOpenEntity, handleOpenPage, entityTarget } = useDetailsPanel();
  const { panelRef, handleProps } = useFloatingPanel(DETAILS_PANEL_ID);
  const actions: DetailsActions = { onShowDetails: handleShowDetails, onGo: handleGo, onOpenEntity: handleOpenEntity, brokenLinkTitle };
  return (
    <aside id="bp-details" hidden={!isVisible} ref={panelRef}>
      {isVisible && model && (
        <>
          <header {...handleProps}>
            <div>
              <h2>{model.title}</h2>
              {model.subtitle && <p>{model.subtitle}</p>}
            </div>
            {handleOpenPage && (
              <button className="bp-details-page" title={OPEN_PAGE_LABEL} aria-label={OPEN_PAGE_LABEL} onClick={handleOpenPage}>
                <Icon name="page" />
              </button>
            )}
            <button id="bp-details-close" title={model.close.title} aria-label={model.close.label} onClick={handleClose}>
              ×
            </button>
          </header>
          <div className="bp-body">
            {entityTarget && <LinkFieldsEditor kind={entityTarget.kind} id={entityTarget.id} />}
            {model.blocks.map((block, index) => (
              <DetailsBlock key={index} block={block} actions={actions} />
            ))}
          </div>
        </>
      )}
    </aside>
  );
};
