import { DETAILS_FILE, ENTITY_EXTENSION } from '@core/bundle';
import type { PackContents } from '@core/model';

export type PackFiles = Record<string, string>;

export type PackLayout = {
  kinds: Map<string, string[]>;
  cards: Map<string, string[]>;
  views: Map<string, string[]>;
  plugins: Map<string, string[]>;
  entities: Map<string, string[]>;
  details: string | null;
};

const PACK_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;

const GROUP_PATTERNS = {
  kinds: /^kinds\/([^/]+)\.ya?ml$/,
  cards: /^cards\/([^/]+)\.html$/,
  views: /^views\/([^/]+)\.(?:ya?ml|html)$/,
  plugins: /^plugins\/([^/]+)\/.+$/,
  entities: /^entities\/([^/]+)\/[^/]+$/,
} as const;

type PackGroup = keyof typeof GROUP_PATTERNS;

const PACK_GROUPS = Object.keys(GROUP_PATTERNS) as PackGroup[];

export const isPackId = (value: string) => PACK_ID_PATTERN.test(value);

const addTo = (groups: Map<string, string[]>, key: string, path: string) => groups.set(key, [...(groups.get(key) ?? []), path]);

export const packLayoutOf = (files: PackFiles): PackLayout => {
  const layout: PackLayout = { kinds: new Map(), cards: new Map(), views: new Map(), plugins: new Map(), entities: new Map(), details: null };
  for (const path of Object.keys(files).sort()) {
    if (path === DETAILS_FILE) {
      layout.details = path;
      continue;
    }
    const group = PACK_GROUPS.find((name) => GROUP_PATTERNS[name].test(path));
    const key = group ? GROUP_PATTERNS[group].exec(path)?.[1] : null;
    if (group && key) addTo(layout[group], key, path);
  }
  return layout;
};

export const isSampleEntityFile = (path: string) => path.endsWith(ENTITY_EXTENSION);

export const sampleEntityAddress = (path: string) => {
  const [, kind = '', file = ''] = path.split('/');
  return `${kind}/${file.slice(0, file.length - ENTITY_EXTENSION.length)}`;
};

const sortedKeys = (groups: Map<string, string[]>) => [...groups.keys()].sort();

export const packContentsOf = (files: PackFiles): PackContents => {
  const layout = packLayoutOf(files);
  return {
    kinds: sortedKeys(layout.kinds),
    cards: sortedKeys(layout.cards),
    views: sortedKeys(layout.views),
    details: layout.details != null,
    plugins: sortedKeys(layout.plugins),
    sample_entities: [...layout.entities.values()].flat().filter(isSampleEntityFile).length,
  };
};
