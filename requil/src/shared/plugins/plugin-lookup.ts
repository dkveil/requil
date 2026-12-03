import type { Importer, RendererComponent, Rule, ViewComponent } from '@core/model';
import type { LoadedPlugin } from './load-plugins';

export const findPluginRenderer = (plugins: LoadedPlugin[], name: string): RendererComponent | null => {
  for (const { plugin } of plugins) {
    const renderer = plugin.renderers?.[name];
    if (renderer) return renderer;
  }
  return null;
};

export const findPluginView = (plugins: LoadedPlugin[], type: string): ViewComponent | null => {
  for (const { plugin } of plugins) {
    const view = plugin.views?.[type];
    if (view) return view;
  }
  return null;
};

export const collectPluginRules = (plugins: LoadedPlugin[]): Rule[] => plugins.flatMap(({ plugin }) => plugin.rules ?? []);

export const collectPluginImporters = (plugins: LoadedPlugin[]): Importer[] => plugins.flatMap(({ plugin }) => plugin.importers ?? []);
