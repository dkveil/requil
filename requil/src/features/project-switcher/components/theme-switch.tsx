import { Icon, Segments, type SegmentOption } from '@shared/components';
import { useTheme, type Theme } from '@shared/lib/theme';

const THEME_OPTIONS: SegmentOption<Theme>[] = [
  { value: 'classic', label: 'Classic theme', content: 'Classic', attributes: { 'data-bp-theme-option': 'classic' } },
  { value: 'minimal', label: 'Minimal light theme', content: <Icon name="sun" />, attributes: { 'data-bp-theme-option': 'minimal' } },
  { value: 'minimal-dark', label: 'Minimal dark theme', content: <Icon name="moon" />, attributes: { 'data-bp-theme-option': 'minimal-dark' } },
  { value: 'minimal-system', label: 'Minimal theme, follow the system', content: <Icon name="monitor" />, attributes: { 'data-bp-theme-option': 'minimal-system' } },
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
