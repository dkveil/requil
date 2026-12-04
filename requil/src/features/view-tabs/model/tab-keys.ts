import type { KeyboardEvent } from 'react';

const RENAME_KEY = 'F2';
const MENU_KEY = 'ContextMenu';
const MENU_FUNCTION_KEY = 'F10';
const OPEN_LIST_KEY = 'ArrowDown';

export const isRenameKey = (event: KeyboardEvent) => event.key === RENAME_KEY;

export const isMenuKey = (event: KeyboardEvent) => event.key === MENU_KEY || (event.key === MENU_FUNCTION_KEY && event.shiftKey);

export const isOpenListKey = (event: KeyboardEvent) => event.key === OPEN_LIST_KEY;
