import { useCallback, useMemo } from 'react';
import type { ProjectIndex } from '@core/index';
import type { EffectiveEntity, SwitchEngine, SwitchState } from '@core/switches';
import type { Bundle, Finding, RegistryPayload, RendererComponent } from '@core/model';
import { findPluginRenderer, type LoadedPlugin } from '@shared/plugins';
import { useProjectStore } from '../model/project-store';
import type { LoadStatus } from '../model/project-store.types';

export const useBundle = (): Bundle | null => useProjectStore((state) => state.bundle);

export const useProjectIndex = (): ProjectIndex | null => useProjectStore((state) => state.projectIndex);

export const useSwitchEngine = (): SwitchEngine | null => useProjectStore((state) => state.engine);

export const useSwitchState = (): SwitchState => useProjectStore((state) => state.switchState);

export const useSelection = (): SwitchState => useProjectStore((state) => state.selection);

export const usePlugins = (): LoadedPlugin[] => useProjectStore((state) => state.plugins);

export const useRegistry = (): RegistryPayload => useProjectStore((state) => state.registry);

export const useProjectId = (): string | null => useProjectStore((state) => state.projectId);

export const useProjectStatus = (): LoadStatus => useProjectStore((state) => state.status);

export const useProjectError = (): string | null => useProjectStore((state) => state.error);

export const useIsOn = (): ((item: unknown) => boolean) => {
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  return useCallback((item: unknown) => (engine ? engine.isOn(switchState, item) : true), [engine, switchState]);
};

export const useEffectiveEntities = (kind: string): EffectiveEntity[] => {
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  return useMemo(() => (engine ? engine.effective(switchState, kind) : []), [engine, switchState, kind]);
};

export const useRenderer = (name: string): RendererComponent | null => {
  const plugins = usePlugins();
  return useMemo(() => findPluginRenderer(plugins, name), [plugins, name]);
};

export const useFindings = (): Finding[] => {
  const projectFindings = useProjectStore((state) => state.projectFindings);
  const pluginFindings = useProjectStore((state) => state.pluginFindings);
  return useMemo(() => [...projectFindings, ...pluginFindings], [projectFindings, pluginFindings]);
};
