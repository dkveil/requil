import { useCallback, useRef, useState } from 'react';
import type { ConceptStatus } from '@core/model';
import { reportSaveError, useProjectActions } from '@entities/project';
import { anchorBelow, type MenuAnchor } from '@shared/components';
import { focusIfConnected } from '@shared/lib/overlay';

export type ConceptOverlay =
  | { name: 'menu'; conceptId: string; anchor: MenuAnchor }
  | { name: 'rename'; conceptId: string }
  | { name: 'split'; conceptId: string }
  | { name: 'create' }
  | null;

export const useConceptOverlay = () => {
  const { updateConcept, deleteConcept } = useProjectActions();
  const [overlay, setOverlay] = useState<ConceptOverlay>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => setOverlay(null), []);

  const closeToTrigger = useCallback(() => {
    setOverlay(null);
    focusIfConnected(triggerRef.current);
  }, []);

  const toggleMenu = (conceptId: string, trigger: HTMLElement) => {
    triggerRef.current = trigger;
    setOverlay((current) =>
      current?.name === 'menu' && current.conceptId === conceptId ? null : { name: 'menu', conceptId, anchor: anchorBelow(trigger) },
    );
  };

  const run = (action: Promise<unknown>) => {
    close();
    action.catch(reportSaveError);
  };

  return {
    overlay,
    triggerRef,
    close,
    closeToTrigger,
    toggleMenu,
    startRename: (conceptId: string) => setOverlay({ name: 'rename', conceptId }),
    startSplit: (conceptId: string) => setOverlay({ name: 'split', conceptId }),
    startCreate: () => setOverlay({ name: 'create' }),
    handleStatus: (conceptId: string, status: ConceptStatus) => run(updateConcept(conceptId, { status })),
    handleDelete: (conceptId: string) => run(deleteConcept(conceptId)),
  };
};

export type ConceptOverlayApi = ReturnType<typeof useConceptOverlay>;
