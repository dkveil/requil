import { registerViewCapabilities } from '@features/views/view-capabilities';
import { LINKS_VIEW_CAPABILITIES, LINKS_VIEW_TYPE } from './links-view-capabilities';

registerViewCapabilities(LINKS_VIEW_TYPE, LINKS_VIEW_CAPABILITIES);

export { LinksView } from './components/links-view';
export { LocalGraph } from './components/local-graph';
export { LINKS_VIEW_TYPE } from './links-view-capabilities';
