export const MOD_KEY = 'Mod';

export type ShortcutEntry = { keys: string[][]; label: string };

export type ShortcutGroup = { title: string; entries: ShortcutEntry[] };

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'General',
    entries: [
      { keys: [[MOD_KEY, 'K']], label: 'Search entities, views and commands' },
      { keys: [['/']], label: 'Search (outside a text field)' },
      { keys: [['?']], label: 'This list of shortcuts' },
      { keys: [['Esc']], label: 'Close a dialog, menu or panel' },
    ],
  },
  {
    title: 'Command palette',
    entries: [
      { keys: [['↑'], ['↓']], label: 'Previous, next result' },
      { keys: [['Enter']], label: 'Open the selected result' },
      { keys: [['Shift', 'Enter']], label: 'Open the selected entity as a page' },
      { keys: [['Esc']], label: 'Close and return focus' },
    ],
  },
  {
    title: 'Canvas',
    entries: [
      { keys: [['+'], ['=']], label: 'Zoom in' },
      { keys: [['-']], label: 'Zoom out' },
      { keys: [['0']], label: 'Reset to 100% and origin' },
      { keys: [[MOD_KEY, 'wheel']], label: 'Zoom at the cursor' },
    ],
  },
  {
    title: 'List',
    entries: [
      { keys: [['J'], ['K']], label: 'Next, previous item' },
      { keys: [['↑'], ['↓']], label: 'Adjacent row (focus on a row)' },
      { keys: [['Space']], label: 'Select or deselect the row' },
      { keys: [['Enter']], label: 'Open the row as a page (or double click)' },
    ],
  },
  {
    title: 'Page',
    entries: [
      { keys: [['Esc']], label: 'Close the page (cancel editing first)' },
      { keys: [['Alt', '←']], label: 'Previous page (browser back)' },
    ],
  },
  {
    title: 'Project menu',
    entries: [
      { keys: [['↑'], ['↓']], label: 'Previous, next item' },
      { keys: [['Home'], ['End']], label: 'First, last item' },
      { keys: [['Tab']], label: 'Close the menu' },
    ],
  },
];
