import type { GitResult } from './run-git';

const MAX_MESSAGE_CHARS = 600;
const HINT_PREFIX = 'hint:';

export const gitMessage = (result: GitResult, fallback: string) => {
  const lines = `${result.err}\n${result.out}`
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith(HINT_PREFIX));
  const text = lines.join(' ').slice(0, MAX_MESSAGE_CHARS);
  return text || fallback;
};
