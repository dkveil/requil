import type { ViewCapabilities } from '@features/views/view-capabilities';
import { parseGraphConfig } from '@core/views';
import { nodeConfigOf, nodeDomId, visibleEntities } from './model/build-graph-nodes';

export const GRAPH_VIEW_TYPE = 'graph';

export const graphCapabilities: ViewCapabilities = {
  isEntityShown: ({ view, engine, switchState }, kind, id) => {
    const { config } = parseGraphConfig(view);
    if (!config || !nodeConfigOf(config, kind)) return false;
    return visibleEntities(engine, switchState, kind).some((entity) => entity.id === id);
  },
  domId: ({ view }, kind, id) => {
    const { config } = parseGraphConfig(view);
    const nodeConfig = config ? nodeConfigOf(config, kind) : undefined;
    return nodeConfig ? nodeDomId(nodeConfig, id) : id;
  },
  showsKind: ({ view }, kind) => {
    const { config } = parseGraphConfig(view);
    return !!config && !!nodeConfigOf(config, kind);
  },
};
