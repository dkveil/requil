import { useEffect } from 'react';

import { useConceptReveal, useProjectActions } from '@entities/project';
import { flashElement } from '@shared/components';

const conceptSelector = (conceptId: string) => `[data-bp-concept="${CSS.escape(conceptId)}"]`;

const stageSelector = (stageId: string) => `[data-bp-stage="${CSS.escape(stageId)}"]`;

const afterPaint = (callback: () => void) => requestAnimationFrame(() => requestAnimationFrame(callback));

const revealElement = (conceptId: string, stageId: string | null) =>
  afterPaint(() => {
    const concept = document.querySelector<HTMLElement>(conceptSelector(conceptId));
    const stage = stageId ? concept?.querySelector<HTMLElement>(stageSelector(stageId)) : null;
    const target = stage ?? concept;
    if (!target) return;
    target.scrollIntoView({ block: 'nearest' });
    flashElement(target);
  });

export const useRevealConcept = (onExpand: (conceptId: string) => void) => {
  const reveal = useConceptReveal();
  const { consumeConceptReveal } = useProjectActions();
  useEffect(() => {
    if (!reveal) return;
    consumeConceptReveal(reveal.seq);
    onExpand(reveal.conceptId);
    revealElement(reveal.conceptId, reveal.stageId);
  }, [reveal, consumeConceptReveal, onExpand]);
};
