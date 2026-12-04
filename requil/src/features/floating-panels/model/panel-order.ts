export const PANEL_LAYER_ATTRIBUTE = 'data-bp-panel-layer';

const TOP_Z_INDEX = 5;
const LAYER_COUNT = 3;
const MAX_TRACKED = 16;

const order: string[] = [];
const elements = new Map<string, Set<HTMLElement>>();

const layerOf = (panelId: string) => {
  const position = order.lastIndexOf(panelId);
  if (position < 0) return 0;
  const rank = order.length - 1 - position;
  return rank < LAYER_COUNT ? LAYER_COUNT - rank : 0;
};

const paint = (panelId: string, element: HTMLElement) => {
  const layer = layerOf(panelId);
  if (!layer) {
    element.removeAttribute(PANEL_LAYER_ATTRIBUTE);
    element.style.removeProperty('z-index');
    if (!element.getAttribute('style')) element.removeAttribute('style');
    return;
  }
  element.setAttribute(PANEL_LAYER_ATTRIBUTE, String(layer));
  element.style.zIndex = String(TOP_Z_INDEX - LAYER_COUNT + layer);
};

const paintAll = () => elements.forEach((set, panelId) => set.forEach((element) => paint(panelId, element)));

export const bringPanelToFront = (panelId: string) => {
  if (order.at(-1) === panelId) return;
  const position = order.indexOf(panelId);
  if (position >= 0) order.splice(position, 1);
  order.push(panelId);
  if (order.length > MAX_TRACKED) order.splice(0, order.length - MAX_TRACKED);
  paintAll();
};

export const panelOrder = (): readonly string[] => order;

export const registerPanelElement = (panelId: string, element: HTMLElement) => {
  const set = elements.get(panelId) ?? new Set<HTMLElement>();
  set.add(element);
  elements.set(panelId, set);
  if (order.at(-1) === panelId) paint(panelId, element);
  else bringPanelToFront(panelId);
  const handlePress = () => bringPanelToFront(panelId);
  element.addEventListener('pointerdown', handlePress, { capture: true });
  return () => {
    element.removeEventListener('pointerdown', handlePress, { capture: true });
    set.delete(element);
    if (!set.size) elements.delete(panelId);
  };
};
