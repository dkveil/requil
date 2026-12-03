import type { PointerEvent as ReactPointerEvent } from 'react';
import { useProjectActions } from '@entities/project';

const PRIMARY_BUTTON = 0;

export const useOpenBackref = () => {
  const { openDetails, setUi } = useProjectActions();
  return (kind: string, id: string, event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== PRIMARY_BUTTON) return;
    event.stopPropagation();
    event.preventDefault();
    setUi({ panelOpen: true });
    openDetails({ kind, id });
  };
};
