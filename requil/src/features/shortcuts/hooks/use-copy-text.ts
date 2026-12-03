import { useEffect, useRef, useState } from 'react';

const COPIED_FEEDBACK_MS = 1500;

const writeClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    return false;
  }
};

export const useCopyText = () => {
  const [isCopied, setIsCopied] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => {
    if (timer.current != null) window.clearTimeout(timer.current);
  }, []);
  const copy = async (text: string) => {
    if (!(await writeClipboard(text))) return;
    setIsCopied(true);
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_MS);
  };
  return { isCopied, copy };
};
