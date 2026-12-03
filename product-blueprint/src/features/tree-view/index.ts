import { registerViewCapabilities } from '@features/views/view-capabilities';
import { TREE_VIEW_CAPABILITIES } from './model/tree-capabilities';

export const TREE_VIEW_TYPE = 'tree';

registerViewCapabilities(TREE_VIEW_TYPE, TREE_VIEW_CAPABILITIES);

export { TreeView } from './components/tree-view';
export { TREE_VIEW_CAPABILITIES } from './model/tree-capabilities';
