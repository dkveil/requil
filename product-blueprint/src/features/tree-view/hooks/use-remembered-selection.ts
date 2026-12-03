import { useEffect, useState } from 'react';
import { useViewEpoch } from '@entities/project';

const rememberedSelection = new Map<string, string>();

export const useRememberedSelection = (viewId: string) => {
  const epoch = useViewEpoch();
  const key = `${viewId}:${epoch}`;
  const [selected, setSelected] = useState(() => rememberedSelection.get(key) ?? '');
  useEffect(() => {
    rememberedSelection.set(key, selected);
  }, [key, selected]);
  return [selected, setSelected] as const;
};
