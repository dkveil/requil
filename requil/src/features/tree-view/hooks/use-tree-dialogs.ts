import { useCallback, useMemo, useState } from 'react';
import type { StepPlace } from '../model/step-places';

export type TreeDialog =
  | { name: 'plan'; nodeId: string }
  | { name: 'stages'; conceptId: string }
  | { name: 'step'; place: StepPlace; title: string }
  | { name: 'transition'; place: StepPlace; title: string }
  | null;

export const useTreeDialogs = () => {
  const [dialog, setDialog] = useState<TreeDialog>(null);
  const close = useCallback(() => setDialog(null), []);
  const openPlan = useCallback((nodeId: string) => setDialog({ name: 'plan', nodeId }), []);
  const openStages = useCallback((conceptId: string) => setDialog({ name: 'stages', conceptId }), []);
  const openStep = useCallback((place: StepPlace, title: string) => setDialog({ name: 'step', place, title }), []);
  const openTransition = useCallback((place: StepPlace, title: string) => setDialog({ name: 'transition', place, title }), []);
  return useMemo(() => ({ dialog, close, openPlan, openStages, openStep, openTransition }), [dialog, close, openPlan, openStages, openStep, openTransition]);
};

export type TreeDialogs = ReturnType<typeof useTreeDialogs>;
