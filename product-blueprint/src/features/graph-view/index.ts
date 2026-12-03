import { registerViewCapabilities } from '@features/views/view-capabilities';
import { GRAPH_VIEW_TYPE, graphCapabilities } from './graph-capabilities';

registerViewCapabilities(GRAPH_VIEW_TYPE, graphCapabilities);

export { GraphView } from './components/graph-view';
export { GRAPH_VIEW_TYPE, graphCapabilities } from './graph-capabilities';
