import type { FrameTokens } from './build-frame-document';

const CLASSIC_TOKENS = { surface: '#f4f4f5', muted: '#71717a', line: '#e4e4e7', accent: '#7c3aed' } as const;

export const readFrameTokens = (): FrameTokens => {
  const root = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body);
  const token = (name: string, fallback: string) => root.getPropertyValue(name).trim() || fallback;
  return {
    scheme: root.colorScheme === 'dark' ? 'dark' : 'light',
    bg: body.backgroundColor,
    text: body.color,
    surface: token('--m-surface-hover', CLASSIC_TOKENS.surface),
    muted: token('--m-text-3', CLASSIC_TOKENS.muted),
    line: token('--m-line', CLASSIC_TOKENS.line),
    accent: token('--m-accent', CLASSIC_TOKENS.accent),
  };
};
