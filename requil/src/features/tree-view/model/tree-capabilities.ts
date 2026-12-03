import { parseTreeViewConfig } from '@core/views/tree-view.schema';
import type { ViewCapabilities, ViewCapabilityContext } from '@features/views/view-capabilities';
import { createTreeModel } from './tree-model';
import { readTreeSources } from './tree-sources';

const showsKind = ({ view }: ViewCapabilityContext, kind: string) =>
  !!parseTreeViewConfig(view).config?.kinds.some((entry) => entry.kind === kind);

const isEntityShown = ({ bundle, engine, switchState, view }: ViewCapabilityContext, kind: string, id: string) => {
  const { config } = parseTreeViewConfig(view);
  if (!config || !config.kinds.some((entry) => entry.kind === kind)) return false;
  const model = createTreeModel({
    bundle,
    config,
    sources: readTreeSources(engine, switchState, config),
    isOn: (item) => engine.isOn(switchState, item),
    switchValues: switchState.values,
  });
  return model.isShown(id);
};

export const TREE_VIEW_CAPABILITIES: ViewCapabilities = {
  isEntityShown,
  showsKind,
  domId: (_context, _kind, id) => id,
};
