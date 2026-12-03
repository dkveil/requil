import { registerViewCapabilities } from '@features/views/view-capabilities';
import { DOC_VIEW_CAPABILITIES, DOC_VIEW_TYPE } from './doc-capabilities';

registerViewCapabilities(DOC_VIEW_TYPE, DOC_VIEW_CAPABILITIES);

export { DocView } from './components/doc-view';
export { DOC_VIEW_CAPABILITIES, DOC_VIEW_TYPE } from './doc-capabilities';
export { possibleEntityIds } from './model/possible-entity-ids';
