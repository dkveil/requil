import type { BlueprintPlugin, Finding, ProjectPayload } from '@core/model';
import { parseBlueprintPlugin } from './plugin.schema';

export type PluginRef = ProjectPayload['plugins'][number];

export type LoadedPlugin = { ref: PluginRef; plugin: BlueprintPlugin };

export type LoadPluginsResult = { plugins: LoadedPlugin[]; findings: Finding[] };

const PLUGIN_EXPORT_NAME = 'plugin';

const loadFinding = (ref: PluginRef, message: string): Finding => ({
  level: 'error',
  code: 'plugin-load',
  message: `Plugin "${ref.id}": ${message}`,
  file: ref.url,
});

const importPluginModule = (url: string): Promise<Record<string, unknown>> => import(/* @vite-ignore */ url);

const loadPlugin = async (ref: PluginRef): Promise<LoadedPlugin | Finding> => {
  try {
    const module = await importPluginModule(ref.url);
    if (!(PLUGIN_EXPORT_NAME in module)) return loadFinding(ref, `module does not export "${PLUGIN_EXPORT_NAME}"`);
    const { plugin, error } = parseBlueprintPlugin(module[PLUGIN_EXPORT_NAME]);
    if (error != null) return loadFinding(ref, error);
    return { ref, plugin };
  } catch (error) {
    return loadFinding(ref, error instanceof Error ? error.message : String(error));
  }
};

const isLoadedPlugin = (value: LoadedPlugin | Finding): value is LoadedPlugin => 'plugin' in value;

export const loadPlugins = async (refs: PluginRef[]): Promise<LoadPluginsResult> => {
  const results = await Promise.all(refs.map(loadPlugin));
  return {
    plugins: results.filter(isLoadedPlugin),
    findings: results.filter((result): result is Finding => !isLoadedPlugin(result)),
  };
};

export const samePluginRefs = (left: PluginRef[], right: PluginRef[]) =>
  left.length === right.length && left.every((ref, index) => ref.url === right[index]?.url && ref.id === right[index]?.id);
