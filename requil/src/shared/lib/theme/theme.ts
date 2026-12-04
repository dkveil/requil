export const THEMES = ['classic', 'minimal', 'minimal-dark', 'minimal-system'] as const;

export type Theme = (typeof THEMES)[number];

type ThemeLook = { family: 'classic' | 'minimal'; scheme: 'light' | 'dark' | null };

export const REFERENCE_THEME: Theme = 'classic';
export const DEFAULT_THEME: Theme = REFERENCE_THEME;
export const THEME_ATTRIBUTE = 'data-bp-theme';
export const SCHEME_ATTRIBUTE = 'data-bp-scheme';
export const THEME_QUERY_PARAM = 'theme';

const THEME_STORAGE_KEY = 'blueprint.theme';
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';

const listeners = new Set<() => void>();
let currentTheme: Theme = DEFAULT_THEME;
let stopFollowingSystem: (() => void) | null = null;

const isTheme = (value: unknown): value is Theme => THEMES.some((theme) => theme === value);

const prefersDark = () => window.matchMedia(DARK_SCHEME_QUERY).matches;

const toLook = (theme: Theme): ThemeLook => {
  if (theme === 'classic') return { family: 'classic', scheme: null };
  if (theme === 'minimal-dark') return { family: 'minimal', scheme: 'dark' };
  if (theme === 'minimal-system') return { family: 'minimal', scheme: prefersDark() ? 'dark' : 'light' };
  return { family: 'minimal', scheme: 'light' };
};

const paint = (theme: Theme) => {
  const root = document.documentElement;
  const { family, scheme } = toLook(theme);
  root.setAttribute(THEME_ATTRIBUTE, family);
  if (scheme) root.setAttribute(SCHEME_ATTRIBUTE, scheme);
  else root.removeAttribute(SCHEME_ATTRIBUTE);
};

const followSystemScheme = (theme: Theme) => {
  stopFollowingSystem?.();
  stopFollowingSystem = null;
  if (theme !== 'minimal-system') return;
  const query = window.matchMedia(DARK_SCHEME_QUERY);
  const handleChange = () => paint(currentTheme);
  query.addEventListener('change', handleChange);
  stopFollowingSystem = () => query.removeEventListener('change', handleChange);
};

const readStoredTheme = () => {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY);
  } catch (error) {
    return null;
  }
};

const storeTheme = (theme: Theme) => {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    return;
  }
};

const dropThemeFromUrl = () => {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(THEME_QUERY_PARAM)) return;
  url.searchParams.delete(THEME_QUERY_PARAM);
  window.history.replaceState(window.history.state, '', url);
};

export const resolveInitialTheme = (): Theme => {
  const requested = new URLSearchParams(window.location.search).get(THEME_QUERY_PARAM);
  if (isTheme(requested)) return requested;
  const stored = readStoredTheme();
  return isTheme(stored) ? stored : DEFAULT_THEME;
};

export const getTheme = (): Theme => currentTheme;

export const applyTheme = (theme: Theme) => {
  currentTheme = theme;
  paint(theme);
  followSystemScheme(theme);
  listeners.forEach((listener) => listener());
};

export const setTheme = (theme: Theme) => {
  applyTheme(theme);
  storeTheme(theme);
  dropThemeFromUrl();
};

export const subscribeTheme = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
