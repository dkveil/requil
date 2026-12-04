export type CaretPoint = { left: number; top: number; height: number };

const MIRRORED_PROPERTIES = [
  'box-sizing',
  'width',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-style',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'font-style',
  'font-variant',
  'font-weight',
  'font-stretch',
  'font-size',
  'line-height',
  'font-family',
  'text-align',
  'text-transform',
  'text-indent',
  'letter-spacing',
  'word-spacing',
  'tab-size',
];

const FALLBACK_LINE_HEIGHT_RATIO = 1.3;

const lineHeightOf = (style: CSSStyleDeclaration) => {
  const value = Number.parseFloat(style.lineHeight);
  return Number.isFinite(value) ? value : Number.parseFloat(style.fontSize) * FALLBACK_LINE_HEIGHT_RATIO;
};

export const caretCoordinates = (element: HTMLTextAreaElement | HTMLInputElement, position: number): CaretPoint => {
  const style = getComputedStyle(element);
  const mirror = document.createElement('div');
  for (const property of MIRRORED_PROPERTIES) mirror.style.setProperty(property, style.getPropertyValue(property));
  mirror.style.position = 'absolute';
  mirror.style.visibility = 'hidden';
  mirror.style.top = '0';
  mirror.style.left = '-9999px';
  mirror.style.overflow = 'hidden';
  mirror.style.whiteSpace = element instanceof HTMLInputElement ? 'pre' : 'pre-wrap';
  mirror.style.overflowWrap = 'break-word';
  mirror.textContent = element.value.slice(0, position);
  const marker = document.createElement('span');
  marker.textContent = element.value.slice(position) || '.';
  mirror.appendChild(marker);
  document.body.appendChild(mirror);
  const rect = element.getBoundingClientRect();
  const left = rect.left + marker.offsetLeft - element.scrollLeft + Number.parseFloat(style.borderLeftWidth);
  const top = rect.top + marker.offsetTop - element.scrollTop + Number.parseFloat(style.borderTopWidth);
  mirror.remove();
  return { left, top, height: lineHeightOf(style) };
};
