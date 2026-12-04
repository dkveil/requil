import { formatAddress } from '@core/index';
import type { ViewCapabilities } from '@features/views/view-capabilities';

export const LINKS_VIEW_TYPE = 'links';

export const LINKS_VIEW_CAPABILITIES: ViewCapabilities = {
  isEntityShown: () => true,
  domId: (_context, kind, id) => formatAddress(kind, id),
  showsKind: () => false,
};
