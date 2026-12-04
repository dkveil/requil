import { parseKanbanViewConfig } from '@core/views';
import { registerViewCapabilities, type ViewCapabilities } from '@features/views/view-capabilities';
import { kanbanCardDomId } from './model/kanban-card-dom-id';

export const KANBAN_VIEW_TYPE = 'kanban';

export const KANBAN_VIEW_CAPABILITIES: ViewCapabilities = {
  isEntityShown: ({ engine, switchState, view }, kind, id) => {
    if (parseKanbanViewConfig(view).config?.kind !== kind) return false;
    const found = engine.effective(switchState, kind).find((item) => item.id === id);
    return !!found && engine.isOn(switchState, found.data);
  },
  domId: (_context, kind, id) => kanbanCardDomId(kind, id),
  showsKind: ({ view }, kind) => parseKanbanViewConfig(view).config?.kind === kind,
};

registerViewCapabilities(KANBAN_VIEW_TYPE, KANBAN_VIEW_CAPABILITIES);
