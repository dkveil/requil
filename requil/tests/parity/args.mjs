import { DEFAULT_STATE_COUNT } from './states.mjs';
import { SCOPES } from './snapshot.mjs';

const DEFAULT_TOLERANCE_PX = 1;

const readFlag = (argv, name) => {
  const match = argv.find((item) => item === `--${name}` || item.startsWith(`--${name}=`));
  if (!match) return null;
  return match.includes('=') ? match.slice(match.indexOf('=') + 1) : true;
};

const THEMES = ['classic', 'minimal', 'minimal-dark', 'minimal-system'];

export const readThemeArg = (argv) => {
  const theme = readFlag(argv, 'theme');
  if (theme == null) return null;
  if (!THEMES.includes(theme)) throw new Error(`args: nieznany motyw ${theme} (dostępne: ${THEMES.join(', ')})`);
  return theme === 'classic' ? null : theme;
};

export const parseArgs = (argv) => {
  const only = readFlag(argv, 'only');
  const scopes = typeof only === 'string' ? only.split(',').map((item) => item.trim()).filter(Boolean) : SCOPES;
  const unknown = scopes.filter((scope) => !SCOPES.includes(scope));
  if (unknown.length) throw new Error(`args: nieznane zakresy ${unknown.join(', ')} (dostępne: ${SCOPES.join(', ')})`);
  const states = readFlag(argv, 'states');
  const tolerance = readFlag(argv, 'tolerance');
  const toolUrl = readFlag(argv, 'tool-url');
  const mode = readFlag(argv, 'self') ? 'self' : readFlag(argv, 'reference-only') ? 'reference-only' : 'tool';
  return {
    mode,
    scopes,
    stateCount: typeof states === 'string' ? Math.max(1, Number.parseInt(states, 10) || DEFAULT_STATE_COUNT) : DEFAULT_STATE_COUNT,
    tolerancePx: typeof tolerance === 'string' ? Number(tolerance) : DEFAULT_TOLERANCE_PX,
    toolUrl: typeof toolUrl === 'string' ? toolUrl : null,
    headed: !!readFlag(argv, 'headed'),
    injectDiff: !!readFlag(argv, 'inject-diff'),
    theme: readThemeArg(argv),
    stateFilter: typeof readFlag(argv, 'state') === 'string' ? readFlag(argv, 'state').split(',') : null,
  };
};
