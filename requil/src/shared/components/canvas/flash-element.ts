import { LIT_CLASS, LIT_DURATION_MS } from './canvas.constants';

export const flashElement = (element: Element, className = LIT_CLASS, durationMs = LIT_DURATION_MS) => {
  element.classList.add(className);
  setTimeout(() => element.classList.remove(className), durationMs);
};
