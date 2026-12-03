export const PROJECT_FILE = 'project.yaml';
export const REPOS_LOCAL_FILE = 'repos.local.yaml';
export const SWITCHES_FILE = 'switches.yaml';
export const DETAILS_FILE = 'details.yaml';
export const ORDER_FILE = '_order.yaml';
export const ENTITY_EXTENSION = '.md';
export const KINDS_DIR = 'kinds';
export const ENTITIES_DIR = 'entities';
export const VIEWS_DIR = 'views';
export const CONCEPTS_DIR = 'concepts';
export const EXPORTS_DIR = 'exports';
export const PLUGINS_DIR = 'plugins';
export const CARDS_DIR = 'cards';
export const UI_DIR = 'ui';
export const INDEX_FILE = 'INDEX.md';
export const FORMAT_FILE = 'FORMAT.md';
export const ENTITY_ID_PATTERN = /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,95}$/;

export const ENTITY_ID_RULE = 'letters, digits, -, _, ., no leading dot, up to 96 chars';

export const isEntityId = (value: string) => ENTITY_ID_PATTERN.test(value);

export const entityFilePath = (kind: string, id: string) => `${ENTITIES_DIR}/${kind}/${id}${ENTITY_EXTENSION}`;

export const orderFilePath = (kind: string) => `${ENTITIES_DIR}/${kind}/${ORDER_FILE}`;

export const yamlFilesIn = (paths: string[], dir: string) =>
  paths
    .filter((path) => path.startsWith(`${dir}/`) && /\.ya?ml$/.test(path) && !path.slice(dir.length + 1).includes('/'))
    .sort();

export const viewHtmlPath = (id: string) => `${VIEWS_DIR}/${id}.html`;

export const conceptFilePath = (id: string) => `${CONCEPTS_DIR}/${id}.yaml`;

export const baseName =(path: string) => (path.split('/').pop() ?? path).replace(/\.[^.]+$/, '');
