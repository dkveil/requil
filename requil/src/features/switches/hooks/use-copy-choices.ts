import { useState } from 'react';

import { useDetails, useSwitchEngine, useSwitchState } from '@entities/project';

type CopyResult = { forState: unknown; forDetails: unknown; text: string };

type UseCopyChoicesResult = { label: string; handleCopy: () => Promise<void> };

export const useCopyChoices = (copyKey: string, idleLabel: string, copiedLabel: string): UseCopyChoicesResult => {
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const details = useDetails();
  const [result, setResult] = useState<CopyResult | null>(null);

  const isCurrent = !!result && result.forState === switchState && result.forDetails === details;

  const handleCopy = async () => {
    const values = Object.fromEntries((engine?.switches() ?? []).map((item) => [item.id, !!switchState.values[item.id]]));
    const text = JSON.stringify({ [copyKey]: values });
    try {
      await navigator.clipboard.writeText(text);
      setResult({ forState: switchState, forDetails: details, text: copiedLabel });
    } catch (error) {
      setResult({ forState: switchState, forDetails: details, text: error ? text : copiedLabel });
    }
  };

  return { label: isCurrent && result ? result.text : idleLabel, handleCopy };
};
