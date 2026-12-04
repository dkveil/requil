import { REFERENCE_THEME } from './theme';
import { useTheme } from './use-theme';

export const useReferenceMode = (): boolean => useTheme().theme === REFERENCE_THEME;
