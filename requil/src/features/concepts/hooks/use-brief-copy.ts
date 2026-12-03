import { useState } from 'react';
import { useCopyText } from '@features/shortcuts';

const BRIEF_LABEL = 'Copy brief for agent';
const BRIEF_PENDING_LABEL = 'Preparing brief…';
const BRIEF_COPIED_LABEL = 'Copied';

const briefLabelOf = (isCopied: boolean, isPending: boolean) => {
  if (isCopied) return BRIEF_COPIED_LABEL;
  return isPending ? BRIEF_PENDING_LABEL : BRIEF_LABEL;
};

export const useBriefCopy = () => {
  const { isCopied, copy } = useCopyText();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copyBrief = async (load: () => Promise<string>) => {
    setError(null);
    setIsPending(true);
    try {
      await copy(await load());
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    }
    setIsPending(false);
  };

  return { label: briefLabelOf(isCopied, isPending), error, copyBrief };
};
