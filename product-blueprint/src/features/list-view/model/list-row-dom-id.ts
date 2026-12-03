const DOM_ID_UNSAFE = /[^A-Za-z0-9_-]/g;

export const listRowDomId = (kind: string, id: string) => `bp-list-row-${kind}-${id}`.replace(DOM_ID_UNSAFE, '_');
