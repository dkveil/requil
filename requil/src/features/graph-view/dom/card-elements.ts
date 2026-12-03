const DOM_ID_ATTRIBUTE = 'data-id';
const CARD_TEMPLATE_ATTRIBUTE = 'data-bp-card-template';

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

const isTemplateCard = (card: HTMLElement) => card.hasAttribute(CARD_TEMPLATE_ATTRIBUTE);

export const cardWidth = (card: HTMLElement, defaultWidth: number) => (isTemplateCard(card) ? card.offsetWidth : defaultWidth);

export const templateCardWidths = (cards: Map<string, HTMLElement>): Record<string, number> =>
  Object.fromEntries([...cards].filter(([, card]) => isTemplateCard(card)).map(([id, card]) => [id, card.offsetWidth]));
