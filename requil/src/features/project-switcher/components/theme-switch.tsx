import { Icon, Segments, type SegmentOption } from '@shared/components';
import { useTheme, type Theme } from '@shared/lib/theme';

const THEME_OPTIONS: SegmentOption<Theme>[] = [
  { value: 'light', label: 'Light theme', content: <Icon name="sun" />, attributes: { 'data-bp-theme-option': 'light' } },
  { value: 'dark', label: 'Dark theme', content: <Icon name="moon" />, attributes: { 'data-bp-theme-option': 'dark' } },
  { value: 'system', label: 'Follow the system theme', content: <Icon name="monitor" />, attributes: { 'data-bp-theme-option': 'system' } },
];

export const ThemeSwitch = () => {
  const { theme, setTheme } = useTheme();
  return (
    <div className="bp-project-menu-theme">
      <span id="bp-theme-menu-title">Theme</span>
      <Segments label="Theme" value={theme} options={THEME_OPTIONS} onChange={setTheme} />
    </div>
  );
};
