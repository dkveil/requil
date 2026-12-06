import { useMemo } from 'react';
import { builtStateOf } from '@core/concepts';
import { useBundle, useIsOn, useShellUi, useSwitchEngine, useSwitchState } from '@entities/project';
import type { TreeViewConfig } from '@core/views/tree-view.schema';
import { createTreeModel, type TreeModel } from '../model/tree-model';
import { readTreeSources } from '../model/tree-sources';

const HIDDEN_KEY_SEPARATOR = '\n';

export const useTreeModel = (config: TreeViewConfig, hidden: string[], isJoined: boolean, onlyBuilt: boolean): TreeModel | null => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const isOn = useIsOn();
  const switchState = useSwitchState();
  const { conceptsOff, conceptStages, currentOnly: isCurrentOnlyOn } = useShellUi();
  const hiddenKey = hidden.join(HIDDEN_KEY_SEPARATOR);
  const hiddenSet = useMemo(() => new Set(hiddenKey ? hiddenKey.split(HIDDEN_KEY_SEPARATOR) : []), [hiddenKey]);
  const planChoice = useMemo(() => ({ conceptsOff, conceptStages }), [conceptsOff, conceptStages]);
  const tracksBuilt = useMemo(() => !!bundle && builtStateOf(bundle).tracks, [bundle]);
  const currentOnly = tracksBuilt && isCurrentOnlyOn && !!bundle?.concepts.length && bundle.concepts.every((concept) => conceptsOff.includes(concept.id));
  return useMemo(() => {
    if (!bundle || !engine) return null;
    const sources = readTreeSources(engine, switchState, config);
    return createTreeModel({ bundle, config, sources, isOn, switchValues: switchState.values, hidden: hiddenSet, isJoined, onlyBuilt, currentOnly, planChoice });
  }, [bundle, engine, config, isOn, switchState, hiddenSet, isJoined, onlyBuilt, currentOnly, planChoice]);
};
