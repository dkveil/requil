import { useMemo } from 'react';
import { useBundle, useIsOn, useSwitchEngine, useSwitchState } from '@entities/project';
import type { TreeViewConfig } from '@core/views/tree-view.schema';
import { createTreeModel, type TreeModel } from '../model/tree-model';
import { readTreeSources } from '../model/tree-sources';

export const useTreeModel = (config: TreeViewConfig): TreeModel | null => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const isOn = useIsOn();
  const switchState = useSwitchState();
  return useMemo(() => {
    if (!bundle || !engine) return null;
    const sources = readTreeSources(engine, switchState, config);
    return createTreeModel({ bundle, config, sources, isOn, switchValues: switchState.values });
  }, [bundle, engine, config, isOn, switchState]);
};
