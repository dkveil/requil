export const THEMES = ['light', 'dark', 'system'] as const;

export type Theme = (typeof THEMES)[number];

type Scheme = 'light' | 'dark';

export const DEFAULT_THEME: Theme = 'system';
export const THEME_ATTRIBUTE = 'data-bp-theme';
export const SCHEME_ATTRIBUTE = 'data-bp-scheme';
export const THEME_QUERY_PARAM = 'theme';

const THEME_FAMILY = 'minimal';
const THEME_STORAGE_KEY = 'blueprint.theme';
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';

const LEGACY_THEMES = new Map<string, Theme>([
  ['minimal', 'light'],
  ['minimal-dark', 'dark'],
  ['minimal-system', 'system'],
  ['classic', DEFAULT_THEME],
]);

const listeners = new Set<() => void>();
let currentTheme: Theme = DEFAULT_THEME;
let stopFollowingSystem: (() => void) | null = null;

const isTheme = (value: unknown): value is Theme => THEMES.some((theme) => theme === value);

const readTheme = (value: string | null): Theme | null => {
  if (isTheme(value)) return value;
  return value == null ? null : (LEGACY_THEMES.get(value) ?? null);
};

const prefersDark = () => window.matchMedia(DARK_SCHEME_QUERY).matches;

const toScheme = (theme: Theme): Scheme => {
  if (theme === 'system') return prefersDark() ? 'dark' : 'light';
  return theme;
};

const paint = (theme: Theme) => {
  const root = document.documentElement;
  root.setAttribute(THEME_ATTRIBUTE, THEME_FAMILY);
  root.setAttribute(SCHEME_ATTRIBUTE, toScheme(theme));
};

const followSystemScheme = (theme: Theme) => {
  stopFollowingSystem?.();
  stopFollowingSystem = null;
  if (theme !== 'system') return;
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

export const resolveInitialTheme = (): Theme =>
  readTheme(new URLSearchParams(window.location.search).get(THEME_QUERY_PARAM)) ?? readTheme(readStoredTheme()) ?? DEFAULT_THEME;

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
