import { useMemo } from 'react';
import type { ViewContext } from '@core/model';
import { useBundle, useIsOn, usePlugins, useProjectActions, useSwitchEngine, useSwitchState, useViewState } from '@entities/project';
import { findPluginRenderer } from '@shared/plugins';

export const useViewContext = (viewId: string): ViewContext | null => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const isOn = useIsOn();
  const plugins = usePlugins();
  const viewState = useViewState(viewId);
  const { setViewState, navigate, openDetails } = useProjectActions();
  return useMemo(() => {
    if (!bundle || !engine) return null;
    const renderers = Object.fromEntries(
      plugins.toReversed().flatMap(({ plugin }) => Object.entries(plugin.renderers ?? {})),
    );
    return {
      bundle,
      engine,
      switchState,
      isOn,
      viewState,
      setViewState: (patch) => setViewState(viewId, patch),
      navigate,
      showDetails: (target) => openDetails(target),
      renderers,
      findRenderer: (name) => findPluginRenderer(plugins, name),
    };
  }, [bundle, engine, switchState, isOn, viewState, plugins, viewId, setViewState, navigate, openDetails]);
};
