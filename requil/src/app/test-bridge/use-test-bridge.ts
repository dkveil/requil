import { useEffect } from 'react';
import { useProjectStatus, useViewEpoch } from '@entities/project';
import { createBlueprintBridge, waitForPaint } from './create-blueprint-bridge';

const installBridge = () => {
  if (!window.blueprint) window.blueprint = createBlueprintBridge();
  return window.blueprint;
};

export const useTestBridge = () => {
  const status = useProjectStatus();
  const epoch = useViewEpoch();
  useEffect(() => {
    const bridge = installBridge();
    if (status !== 'ready') {
      bridge.ready = false;
      return;
    }
    let isCancelled = false;
    waitForPaint().then(() => {
      if (!isCancelled) bridge.ready = true;
    });
    return () => {
      isCancelled = true;
    };
  }, [status, epoch]);
};
