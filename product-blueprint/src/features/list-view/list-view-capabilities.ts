import { registerViewCapabilities, type ViewCapabilities } from '@features/views/view-capabilities';
import { parseListViewConfig } from '@core/views';
import { listRowDomId } from './model/list-row-dom-id';

export const LIST_VIEW_TYPE = 'list';

export const LIST_VIEW_CAPABILITIES: ViewCapabilities = {
  isEntityShown: ({ engine, switchState, view }, kind, id) => {
    const { config } = parseListViewConfig(view);
    if (!config?.kinds.includes(kind)) return false;
    const found = engine.effective(switchState, kind).find((item) => item.id === id);
    return !!found && engine.isOn(switchState, found.data);
  },
  domId: (_context, kind, id) => listRowDomId(kind, id),
  showsKind: ({ view }, kind) => !!parseListViewConfig(view).config?.kinds.includes(kind),
};

registerViewCapabilities(LIST_VIEW_TYPE, LIST_VIEW_CAPABILITIES);
