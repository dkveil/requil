import type { PaletteItem } from './palette-item.types';

export const paletteOptionId = (item: PaletteItem) => `bp-palette-${item.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
