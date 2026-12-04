const EYE_OUTLINE = 'M1.5 8s2.4-4.5 6.5-4.5 6.5 4.5 6.5 4.5-2.4 4.5-6.5 4.5S1.5 8 1.5 8Z';
const EYE_PUPIL = 'M10 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z';

export const ICON_PATHS = {
  eye: [EYE_OUTLINE, EYE_PUPIL],
  'eye-off': [EYE_OUTLINE, EYE_PUPIL, 'M2.5 13.5 13.5 2.5'],
  minus: ['M3.5 8h9'],
  plus: ['M8 3.5v9', 'M3.5 8h9'],
  fit: ['M2.5 5.5v-2a1 1 0 0 1 1-1h2', 'M10.5 2.5h2a1 1 0 0 1 1 1v2', 'M13.5 10.5v2a1 1 0 0 1-1 1h-2', 'M5.5 13.5h-2a1 1 0 0 1-1-1v-2', 'M6 6.5h4v3H6z'],
  arrange: ['M2.5 2.5h4v4h-4z', 'M9.5 2.5h4v11h-4z', 'M2.5 9.5h4v4h-4z'],
  reset: ['M2.5 8a5.5 5.5 0 1 0 1.61-3.89L2.5 5.5', 'M2.5 2.5v3h3'],
  'chevron-down': ['M4.5 6.5 8 10l3.5-3.5'],
  folder: ['M2 4.5a1 1 0 0 1 1-1h2.8l1.5 1.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4.5Z'],
  check: ['M3.5 8.5 6.5 11.5 12.5 4.5'],
  sun: ['M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z', 'M8 1.5v1.25M8 13.25v1.25M1.5 8h1.25M13.25 8h1.25M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9'],
  moon: ['M13.5 9.6A5.5 5.5 0 1 1 6.4 2.5a4.5 4.5 0 0 0 7.1 7.1Z'],
  monitor: ['M2 3.5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-7Z', 'M5.5 14h5', 'M8 11.5V14'],
  search: ['M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z', 'M10.2 10.2 13.5 13.5'],
  keyboard: ['M1.5 4.5a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7Z', 'M4.5 6.5h0M7 6.5h0M9.5 6.5h0M11.5 6.5h0M5 9.5h6'],
  alert: ['M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z', 'M8 5v3.5', 'M8 11h0'],
  move: ['M2.5 8h10', 'M9.5 4.5 13 8l-3.5 3.5'],
  page: ['M4 1.5h5.5L12.5 4.5v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z', 'M9.5 1.5v3h3', 'M5.5 8h5', 'M5.5 10.5h5'],
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof ICON_PATHS;
