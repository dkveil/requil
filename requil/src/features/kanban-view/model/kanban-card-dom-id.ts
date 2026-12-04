const DOM_ID_UNSAFE = /[^A-Za-z0-9_-]/g;

export const kanbanCardDomId = (kind: string, id: string) => `bp-kanban-card-${kind}-${id}`.replace(DOM_ID_UNSAFE, '_');
