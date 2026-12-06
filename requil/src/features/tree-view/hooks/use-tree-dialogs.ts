import { useCallback, useMemo, useState } from 'react';

export type TreeDialog = { name: 'plan'; nodeId: string } | { name: 'stages'; conceptId: string } | null;

export const useTreeDialogs = () => {
  const [dialog, setDialog] = useState<TreeDialog>(null);
  const close = useCallback(() => setDialog(null), []);
  const openPlan = useCallback((nodeId: string) => setDialog({ name: 'plan', nodeId }), []);
  const openStages = useCallback((conceptId: string) => setDialog({ name: 'stages', conceptId }), []);
  return useMemo(() => ({ dialog, close, openPlan, openStages }), [dialog, close, openPlan, openStages]);
};

export type TreeDialogs = ReturnType<typeof useTreeDialogs>;
