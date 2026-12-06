import { useState } from 'react';
import { useCopyText } from '@features/shortcuts';

export type BriefCopyTexts = { copyBrief: string; preparing: string; copied: string };

const DEFAULT_TEXTS: BriefCopyTexts = { copyBrief: 'Copy brief for agent', preparing: 'Preparing brief…', copied: 'Copied' };

const briefLabelOf = (texts: BriefCopyTexts, isCopied: boolean, isPending: boolean) => {
  if (isCopied) return texts.copied;
  return isPending ? texts.preparing : texts.copyBrief;
};

export const useBriefCopy = (texts: BriefCopyTexts = DEFAULT_TEXTS) => {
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

  return { label: briefLabelOf(texts, isCopied, isPending), error, copyBrief };
};
