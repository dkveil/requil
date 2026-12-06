import type { RefObject } from 'react';
import { CONCEPT_STATUSES, type ConceptStatus } from '@core/model';
import { fillLabel, type MapPanelLabels } from '@core/views';
import { PopoverMenu, type MenuAnchor } from '@shared/components';
import { cn } from '@shared/lib/cn';
import { useConceptMenu } from '../hooks/use-concept-menu';
import type { ConceptSectionView } from '../model/build-concepts-view';

type ConceptMenuProps = {
  concept: ConceptSectionView;
  labels: MapPanelLabels;
  anchor: MenuAnchor;
  triggerRef: RefObject<HTMLElement | null>;
  onSplit: () => void;
  onPlan: () => void;
  onRename: () => void;
  onStatus: (status: ConceptStatus) => void;
  onDelete: () => void;
  onClose: () => void;
  onReturnFocus: () => void;
};

export const ConceptMenu = ({ concept, labels, anchor, triggerRef, onSplit, onPlan, onRename, onStatus, onDelete, onClose, onReturnFocus }: ConceptMenuProps) => {
  const menu = useConceptMenu(concept, labels);
  return (
    <PopoverMenu label={fillLabel(labels.conceptActions, { concept: concept.name })} anchor={anchor} triggerRef={triggerRef} onClose={onClose} onReturnFocus={onReturnFocus}>
      <button type="button" role="menuitem" data-bp-action="copy-concept-brief" onClick={menu.handleCopyBrief}>
        <span aria-live="polite">{menu.briefLabel}</span>
        <small className={cn(menu.hasBriefError && 'bp-menu-error')}>{menu.briefHint}</small>
      </button>
      <button
        type="button"
        role="menuitem"
        data-bp-action="split-concept"
        aria-disabled={!!menu.splitBlocker}
        onClick={() => (menu.splitBlocker ? null : onSplit())}
      >
        {labels.split}
        <small>{menu.splitHint}</small>
      </button>
      <button type="button" role="menuitem" data-bp-action="plan-stages" onClick={onPlan}>
        {labels.planStages}
        <small>{menu.stagesHint}</small>
      </button>
      <button type="button" role="menuitem" data-bp-action="rename-concept" onClick={onRename}>
        {labels.rename}
      </button>
      <hr />
      <h3>{labels.statusHeading}</h3>
      {CONCEPT_STATUSES.map((status) => (
        <button key={status} type="button" role="menuitemradio" aria-checked={concept.status === status} data-bp-status={status} onClick={() => onStatus(status)}>
          {labels.status[status]}
        </button>
      ))}
      <hr />
      <button
        type="button"
        role="menuitem"
        className="bp-menu-danger"
        data-bp-action="delete-concept"
        onClick={() => (menu.isConfirmingDelete ? onDelete() : menu.confirmDelete())}
      >
        {menu.isConfirmingDelete ? fillLabel(labels.deleteConfirm, { concept: concept.name }) : labels.deleteConcept}
      </button>
    </PopoverMenu>
  );
};
