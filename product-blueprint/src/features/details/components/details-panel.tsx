import { useDetailsPanel } from '../hooks/use-details-panel';
import { DetailsBlock } from './details-block';
import type { DetailsActions } from './details-link';

export const DetailsPanel = () => {
  const { model, isVisible, brokenLinkTitle, handleClose, handleShowDetails, handleGo, handleOpenEntity } = useDetailsPanel();
  const actions: DetailsActions = { onShowDetails: handleShowDetails, onGo: handleGo, onOpenEntity: handleOpenEntity, brokenLinkTitle };
  return (
    <aside id="bp-details" hidden={!isVisible}>
      {isVisible && model && (
        <>
          <header>
            <div>
              <h2>{model.title}</h2>
              {model.subtitle && <p>{model.subtitle}</p>}
            </div>
            <button id="bp-details-close" title={model.close.title} aria-label={model.close.label} onClick={handleClose}>
              ×
            </button>
          </header>
          <div className="bp-body">
            {model.blocks.map((block, index) => (
              <DetailsBlock key={index} block={block} actions={actions} />
            ))}
          </div>
        </>
      )}
    </aside>
  );
};
