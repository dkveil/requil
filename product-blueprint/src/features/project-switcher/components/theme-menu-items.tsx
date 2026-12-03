import { THEMES, useTheme, type Theme } from '@shared/lib/theme';

const THEME_LABELS: Record<Theme, string> = {
  classic: 'classic',
  minimal: 'minimal light',
  'minimal-dark': 'minimal dark',
  'minimal-system': 'minimal, follow system',
};

export const ThemeMenuItems = () => {
  const { theme, setTheme } = useTheme();
  return (
    <div role="group" aria-labelledby="bp-theme-menu-title" className="bp-project-menu-themes">
      <h3 id="bp-theme-menu-title">Theme</h3>
      {THEMES.map((option) => (
        <button key={option} type="button" role="menuitemradio" aria-checked={option === theme} data-bp-theme-option={option} onClick={() => setTheme(option)}>
          {THEME_LABELS[option]}
        </button>
      ))}
    </div>
  );
};
