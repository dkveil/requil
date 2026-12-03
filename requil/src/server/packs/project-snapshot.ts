import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { CARDS_DIR, DETAILS_FILE, KINDS_DIR, PLUGINS_DIR, PROJECT_FILE, VIEWS_DIR } from '@core/bundle';
import type { ProjectSnapshot } from '@core/packs';
import { ProjectConfigSchema } from '@core/schema';

const YAML_FILE = /\.ya?ml$/;
const HTML_FILE = /\.html$/;
const VIEW_FILE = /\.(?:ya?ml|html)$/;
const SCRIPT_FILE = /\.[jt]sx?$/;

const namesIn = (dir: string, pattern: RegExp) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((name) => pattern.test(name))
        .map((name) => name.replace(pattern, ''))
    : [];

const pluginNamesIn = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir).map((name) => name.replace(SCRIPT_FILE, '')) : []);

const unique = (values: string[]) => [...new Set(values)].sort();

const readText = (file: string) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null);

export const readProjectSnapshot = (dir: string): ProjectSnapshot | string => {
  const projectText = readText(path.join(dir, PROJECT_FILE));
  if (projectText == null) return `there is no project in ${dir}`;
  let raw: unknown;
  try {
    raw = parse(projectText);
  } catch (error) {
    return `${PROJECT_FILE} is not valid YAML: ${error instanceof Error ? error.message : String(error)}`;
  }
  const parsed = ProjectConfigSchema.safeParse(raw);
  if (!parsed.success) return `${PROJECT_FILE} is not valid: ${parsed.error.issues[0]?.message ?? ''}`;
  const config = parsed.data;
  const listedPlugins = (config.plugins ?? []).map((entry) => path.basename(entry).replace(SCRIPT_FILE, ''));
  return {
    id: config.id,
    projectText,
    detailsText: readText(path.join(dir, DETAILS_FILE)),
    kinds: unique(namesIn(path.join(dir, KINDS_DIR), YAML_FILE)),
    cards: unique(namesIn(path.join(dir, CARDS_DIR), HTML_FILE)),
    views: unique(namesIn(path.join(dir, VIEWS_DIR), VIEW_FILE)),
    plugins: unique([...pluginNamesIn(path.join(dir, PLUGINS_DIR)), ...listedPlugins]),
    packs: config.packs ?? [],
  };
};
