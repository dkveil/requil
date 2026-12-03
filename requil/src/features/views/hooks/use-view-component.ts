import { useMemo } from 'react';
import type { ViewComponent } from '@core/model';
import { usePlugins } from '@entities/project';
import { findPluginView } from '@shared/plugins';
import { UnknownView } from '../components/unknown-view';
import { getRegisteredViewType } from '../model/view-registry';

export const useViewComponent = (type: string): ViewComponent => {
  const plugins = usePlugins();
  return useMemo(() => getRegisteredViewType(type) ?? findPluginView(plugins, type) ?? UnknownView, [plugins, type]);
};
