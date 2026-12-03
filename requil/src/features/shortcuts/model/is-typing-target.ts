const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

export const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement && (TYPING_TAGS.has(target.tagName) || target.isContentEditable);
