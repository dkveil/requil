import { useEffect, useRef } from 'react';
import { isTypingTarget } from '@features/shortcuts';

const STEP_BY_KEY: Record<string, number> = { j: 1, k: -1 };

export const useRowKeys = (onStep: (step: number) => void) => {
  const handler = useRef(onStep);
  handler.current = onStep;
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const step = STEP_BY_KEY[event.key];
      if (!step || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      handler.current(step);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
};
