import { createSwitchEngine } from '@core/switches';
import { buildProjectIndex, type ProjectIndex } from '@core/index';
import { checkProject } from '@core/views';
import type { ProjectPayload } from '@core/model';
import { clearCanvasMemory } from '@shared/components';
import { loadPlugins, runPluginRules, samePluginRefs, type LoadPluginsResult } from '@shared/plugins';
import { fetchProject, fetchRegistry, postProject } from '../api/project-api';
import type { ProjectActions, ProjectState } from './project-store.types';
import { normalizeShellUi } from './shell-ui';
import type { StoreGet, StoreSet } from './store-api.types';

type LoadActions = Pick<ProjectActions, 'loadRegistry' | 'openProject' | 'createProject' | 'reloadProject'>;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const reusePlugins = (state: ProjectState, payload: ProjectPayload): LoadPluginsResult | null =>
  state.bundle && samePluginRefs(state.pluginRefs, payload.plugins) ? { plugins: state.plugins, findings: state.pluginFindings } : null;

const fetchLoaded = async (projectId: string, state: ProjectState | null) => {
  const payload = await fetchProject(projectId);
  const plugins = (state && reusePlugins(state, payload)) ?? (await loadPlugins(payload.plugins));
  return { payload, plugins };
};

const indexOf = (payload: ProjectPayload): ProjectIndex | null => {
  try {
    return buildProjectIndex(payload.bundle);
  } catch (error) {
    return null;
  }
};

const loadedFields = (payload: ProjectPayload, plugins: LoadPluginsResult) => ({
  status: 'ready' as const,
  error: null,
  bundle: payload.bundle,
  projectFindings: [...checkProject(payload.bundle, { reportUnknownViewTypes: false }), ...runPluginRules(plugins.plugins, payload.bundle)],
  projectIndex: indexOf(payload),
  pluginRefs: payload.plugins,
  plugins: plugins.plugins,
  pluginFindings: plugins.findings,
});

export const createLoadActions = (set: StoreSet, get: StoreGet): LoadActions => {
  let loadToken = 0;

  return {
    loadRegistry: async () => {
      set({ registryStatus: 'loading', registryError: null });
      try {
        set({ registry: await fetchRegistry(), registryStatus: 'ready' });
      } catch (error) {
        set({ registryStatus: 'error', registryError: messageOf(error) });
      }
    },

    openProject: async (projectId) => {
      const token = ++loadToken;
      clearCanvasMemory();
      set({ projectId, status: 'loading', error: null, details: null, hoveredSwitch: null, pendingFocus: null });
      try {
        const { payload, plugins } = await fetchLoaded(projectId, null);
        if (token !== loadToken) return;
        const engine = createSwitchEngine(payload.bundle);
        set({
          ...loadedFields(payload, plugins),
          engine,
          switchState: engine.restore({ switches: payload.ui.switches, defaultsRev: payload.ui.defaultsRev }),
          ui: normalizeShellUi(payload.ui, payload.bundle.views),
          layout: payload.layout,
          viewEpoch: get().viewEpoch + 1,
        });
      } catch (error) {
        if (token !== loadToken) return;
        set({ status: 'error', error: messageOf(error), bundle: null, projectFindings: [], projectIndex: null, engine: null, plugins: [], pluginRefs: [], pluginFindings: [] });
      }
    },

    createProject: async (input) => {
      const entry = await postProject(input);
      await get().loadRegistry();
      return entry;
    },

    reloadProject: async () => {
      const { projectId } = get();
      if (!projectId) return;
      const token = ++loadToken;
      try {
        const { payload, plugins } = await fetchLoaded(projectId, get());
        if (token !== loadToken) return;
        const engine = createSwitchEngine(payload.bundle);
        const { switchState, ui } = get();
        set({
          ...loadedFields(payload, plugins),
          engine,
          switchState: engine.restore({ switches: switchState.values, defaultsRev: switchState.defaultsRev }),
          ui: { ...ui, activeView: normalizeShellUi(ui, payload.bundle.views).activeView },
        });
      } catch (error) {
        if (token !== loadToken) return;
        set({ error: messageOf(error) });
      }
    },
  };
};
