import { useIsOverlayOpen } from '../model/shell-overlays';
import { ShortcutsDialogContent } from './shortcuts-dialog-content';

export const ShortcutsDialog = () => {
  const isOpen = useIsOverlayOpen('shortcuts');
  return isOpen ? <ShortcutsDialogContent /> : null;
};
