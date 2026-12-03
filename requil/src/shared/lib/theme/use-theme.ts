import { useSyncExternalStore } from 'react';
import { getTheme, setTheme, subscribeTheme } from './theme';

export const useTheme = () => {
  const theme = useSyncExternalStore(subscribeTheme, getTheme);
  return { theme, setTheme };
};
