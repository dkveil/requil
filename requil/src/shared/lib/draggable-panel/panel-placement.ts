export type PanelPosition = { x: number; y: number };

type PanelSize = { width: number; height: number };

const PANEL_MARGIN_PX = 8;

export const MOVED_ATTRIBUTE = 'data-bp-moved';

export const DRAGGING_ATTRIBUTE = 'data-bp-dragging';

const PLACEMENT_PROPERTIES = ['left', 'top', 'right', 'bottom'];

const clampAxis = (value: number, size: number, limit: number) =>
  Math.max(PANEL_MARGIN_PX, Math.min(Math.round(value), Math.floor(limit - size - PANEL_MARGIN_PX)));

const clampPanelPosition = (position: PanelPosition, size: PanelSize, viewport: PanelSize): PanelPosition => ({
  x: clampAxis(position.x, size.width, viewport.width),
  y: clampAxis(position.y, size.height, viewport.height),
});

export const placePanel = (panel: HTMLElement, position: PanelPosition): PanelPosition => {
  const { width, height } = panel.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const placed = clampPanelPosition(position, { width, height }, { width: clientWidth, height: clientHeight });
  panel.style.left = `${placed.x}px`;
  panel.style.top = `${placed.y}px`;
  panel.style.right = 'auto';
  panel.style.bottom = 'auto';
  panel.setAttribute(MOVED_ATTRIBUTE, '');
  return placed;
};

export const clearPanelPlacement = (panel: HTMLElement) => {
  if (!panel.hasAttribute(MOVED_ATTRIBUTE)) return;
  PLACEMENT_PROPERTIES.forEach((name) => panel.style.removeProperty(name));
  panel.removeAttribute(MOVED_ATTRIBUTE);
  if (!panel.getAttribute('style')) panel.removeAttribute('style');
};
