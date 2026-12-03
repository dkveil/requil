import { useIsOverlayOpen } from '@features/shortcuts';
import { PaletteDialog } from './palette-dialog';

export const CommandPalette = () => {
  const isOpen = useIsOverlayOpen('palette');
  return isOpen ? <PaletteDialog /> : null;
};
