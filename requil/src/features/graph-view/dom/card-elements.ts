const DOM_ID_ATTRIBUTE = 'data-id';

export const cardElements = (layer: HTMLElement): Map<string, HTMLElement> => {
  const cards = new Map<string, HTMLElement>();
  for (const child of layer.children) {
    const id = child.getAttribute(DOM_ID_ATTRIBUTE);
    if (child instanceof HTMLElement && id != null && !cards.has(id)) cards.set(id, child);
  }
  return cards;
};

export const findRow = (card: HTMLElement, attribute: string, key: string): HTMLElement | null => {
  if (!attribute || !key) return null;
  const name = `data-${attribute}`;
  for (const element of card.querySelectorAll<HTMLElement>(`[${name}]`)) {
    if (element.getAttribute(name) === key) return element;
  }
  return null;
};
