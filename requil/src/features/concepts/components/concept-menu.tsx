import type { RefObject } from 'react';
import { CONCEPT_STATUSES, type ConceptStatus } from '@core/model';
import { PopoverMenu, type MenuAnchor } from '@shared/components';
import { cn } from '@shared/lib/cn';
import { useConceptMenu } from '../hooks/use-concept-menu';
import type { ConceptSectionView } from '../model/build-concepts-view';
import { CONCEPT_STATUS_LABELS } from '../model/concept-status-labels';

type ConceptMenuProps = {
  concept: ConceptSectionView;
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

export const ConceptMenu = ({ concept, anchor, triggerRef, onSplit, onPlan, onRename, onStatus, onDelete, onClose, onReturnFocus }: ConceptMenuProps) => {
  const menu = useConceptMenu(concept);
  return (
    <PopoverMenu label={`Concept ${concept.name}`} anchor={anchor} triggerRef={triggerRef} onClose={onClose} onReturnFocus={onReturnFocus}>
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
        Split off ticked features…
        <small>{menu.splitHint}</small>
      </button>
      <button type="button" role="menuitem" data-bp-action="plan-stages" onClick={onPlan}>
        Plan stages…
        <small>{menu.stagesHint}</small>
      </button>
      <button type="button" role="menuitem" data-bp-action="rename-concept" onClick={onRename}>
        Rename…
      </button>
      <hr />
      <h3>Status</h3>
      {CONCEPT_STATUSES.map((status) => (
        <button key={status} type="button" role="menuitemradio" aria-checked={concept.status === status} data-bp-status={status} onClick={() => onStatus(status)}>
          {CONCEPT_STATUS_LABELS[status]}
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
        {menu.isConfirmingDelete ? `Delete “${concept.name}”? Click again to confirm` : 'Delete concept'}
      </button>
    </PopoverMenu>
  );
};
