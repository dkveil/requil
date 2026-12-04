import type { FrameTokens } from './build-frame-document';

export const readFrameTokens = (): FrameTokens => {
  const root = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body);
  const token = (name: string) => root.getPropertyValue(name).trim();
  return {
    scheme: root.colorScheme === 'dark' ? 'dark' : 'light',
    bg: body.backgroundColor,
    text: body.color,
    surface: token('--m-surface-hover'),
    muted: token('--m-text-3'),
    line: token('--m-line'),
    accent: token('--m-accent'),
  };
};
