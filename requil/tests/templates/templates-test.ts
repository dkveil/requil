import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';
import { parseTemplateManifest, TEMPLATE_MANIFEST_FILE, type TemplateManifest } from '@server/registry';
import { runCli } from '../index/run-cli';
import { validateJsonSchema } from './json-schema';
import { templatePackChecks } from './embedded-pack-checks';
import { packChecks, type ModuleLoader } from './pack-checks';

type Check = { label: string; ok: boolean; detail?: string };
type Contents = Extract<TemplateManifest, { type: 'project' }>['contents'];
type TemplateType = TemplateManifest['type'];

const REPO_ROOT = resolve(import.meta.dirname, '../../..');
const PROJECT_TEMPLATES_DIR = join(REPO_ROOT, 'templates/projects');
const CARD_TEMPLATES_DIR = join(REPO_ROOT, 'templates/cards');
const PACKS_DIR = join(REPO_ROOT, 'templates/packs');
const TYPE_FOLDERS: Record<TemplateType, string> = { project: 'templates/projects', card: 'templates/cards', pack: 'templates/packs' };
const EXAMPLES_DIR = join(REPO_ROOT, 'examples');
const SCHEMA_FILE = join(REPO_ROOT, 'docs/schemas/template.v1.json');
const EXAMPLES_REGISTRY = join(EXAMPLES_DIR, 'registry.yaml');
const CARD_FILE = 'card.html';
const CLEAN_CHECK = 'Errors: 0, warnings: 0.';
const GITIGNORE_LINES = ['ui/state.json', 'repos.local.yaml'];
const GENERATED_ENTRIES = ['INDEX.md', 'FORMAT.md', 'index', 'ui'];

const subdirs = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
    : [];

const baseNames = (dir: string, extension: RegExp) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((name) => extension.test(name))
        .map((name) => name.replace(extension, ''))
        .sort()
    : [];

const countFiles = (dir: string, extension: RegExp): number =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).reduce(
        (sum, entry) => sum + (entry.isDirectory() ? countFiles(join(dir, entry.name), extension) : extension.test(entry.name) ? 1 : 0),
        0,
      )
    : 0;

const realContents = (dir: string): Contents => ({
  kinds: baseNames(join(dir, 'kinds'), /\.ya?ml$/),
  views: baseNames(join(dir, 'views'), /\.ya?ml$/),
  switches: existsSync(join(dir, 'switches.yaml')),
  details: existsSync(join(dir, 'details.yaml')),
  plugins: subdirs(join(dir, 'plugins')),
  sample_entities: countFiles(join(dir, 'entities'), /\.md$/),
});

const sortedContents = (contents: Contents) => ({ ...contents, kinds: [...contents.kinds].sort(), views: [...contents.views].sort(), plugins: [...contents.plugins].sort() });

const readSchema = () => JSON.parse(readFileSync(SCHEMA_FILE, 'utf8')) as Record<string, unknown>;

export const manifestChecks = (dir: string, id: string, type: TemplateType, schema: Record<string, unknown>): { checks: Check[]; manifest: TemplateManifest | null } => {
  const label = `${TYPE_FOLDERS[type]}/${id}`;
  const file = join(dir, TEMPLATE_MANIFEST_FILE);
  const raw: unknown = existsSync(file) ? parse(readFileSync(file, 'utf8')) : null;
  const schemaProblems = raw == null ? [`${TEMPLATE_MANIFEST_FILE} is missing`] : validateJsonSchema(schema, raw);
  const parsed = parseTemplateManifest(dir);
  const manifest = parsed.manifest;
  return {
    manifest,
    checks: [
      { label: `${label}: ${TEMPLATE_MANIFEST_FILE} matches docs/schemas/template.v1.json`, ok: !schemaProblems.length, detail: schemaProblems.join('; ') },
      { label: `${label}: ${TEMPLATE_MANIFEST_FILE} is read by the tool`, ok: Boolean(manifest), detail: parsed.error ?? '' },
      { label: `${label}: id and type match the folder`, ok: manifest?.id === id && manifest.type === type, detail: `${manifest?.id ?? '?'} ${manifest?.type ?? '?'}` },
    ],
  };
};

const gitignoreCheck = (dir: string, label: string): Check => {
  const file = join(dir, '.gitignore');
  const lines = existsSync(file) ? readFileSync(file, 'utf8').split(/\r?\n/) : [];
  const missing = GITIGNORE_LINES.filter((line) => !lines.includes(line));
  return { label: `${label}: .gitignore keeps personal state out of git`, ok: !missing.length, detail: `missing: ${missing.join(', ')}` };
};

const checkOnCopy = async (dir: string, label: string): Promise<Check> => {
  const root = mkdtempSync(join(tmpdir(), 'requil-templates-'));
  try {
    const copy = join(root, 'project');
    cpSync(dir, copy, { recursive: true });
    const run = await runCli(['check', copy]);
    return { label: `${label}: check on a copy gives 0 errors and 0 warnings`, ok: run.code === 0 && run.out.includes(CLEAN_CHECK), detail: run.out.trim() };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

const projectTemplateChecks = async (id: string, schema: Record<string, unknown>): Promise<Check[]> => {
  const dir = join(PROJECT_TEMPLATES_DIR, id);
  const label = `templates/projects/${id}`;
  const { checks, manifest } = manifestChecks(dir, id, 'project', schema);
  const real = realContents(dir);
  const declared = manifest?.type === 'project' ? sortedContents(manifest.contents) : null;
  const generated = GENERATED_ENTRIES.filter((entry) => existsSync(join(dir, entry)));
  return [
    ...checks,
    { label: `${label}: declared contents match the files`, ok: JSON.stringify(declared) === JSON.stringify(real), detail: `declared ${JSON.stringify(declared)}, real ${JSON.stringify(real)}` },
    { label: `${label}: no generated files or UI state`, ok: !generated.length, detail: generated.join(', ') },
    gitignoreCheck(dir, label),
    ...templatePackChecks(dir, label, PACKS_DIR),
    await checkOnCopy(dir, label),
  ];
};

const cardTemplateChecks = (id: string, schema: Record<string, unknown>): Check[] => {
  const dir = join(CARD_TEMPLATES_DIR, id);
  return [...manifestChecks(dir, id, 'card', schema).checks, { label: `templates/cards/${id}: ${CARD_FILE} exists`, ok: existsSync(join(dir, CARD_FILE)) }];
};

const registeredExamples = () => {
  const parsed = parse(readFileSync(EXAMPLES_REGISTRY, 'utf8')) as { projects?: { path?: string }[] } | null;
  return (parsed?.projects ?? []).map((entry) => entry.path ?? '').sort();
};

const exampleChecks = async (id: string, registered: string[]): Promise<Check[]> => {
  const dir = join(EXAMPLES_DIR, id);
  const label = `examples/${id}`;
  const verify = await runCli(['index', dir, '--verify']);
  return [
    { label: `${label}: listed in examples/registry.yaml`, ok: registered.includes(id) },
    { label: `${label}: committed index is current`, ok: verify.code === 0, detail: verify.out.trim() },
    gitignoreCheck(dir, label),
    await checkOnCopy(dir, label),
  ];
};

export const main = async (_args: string[] = [], runtime: { loadModule: ModuleLoader } | null = null): Promise<Check[]> => {
  const schema = readSchema();
  const projectIds = subdirs(PROJECT_TEMPLATES_DIR);
  const cardIds = subdirs(CARD_TEMPLATES_DIR);
  const packIds = subdirs(PACKS_DIR);
  const exampleIds = subdirs(EXAMPLES_DIR).filter((id) => existsSync(join(EXAMPLES_DIR, id, 'project.yaml')));
  const registered = registeredExamples();
  const checks: Check[] = [
    {
      label: `found ${projectIds.length} project templates, ${cardIds.length} card templates, ${packIds.length} packs, ${exampleIds.length} examples`,
      ok: projectIds.length > 0 && cardIds.length > 0 && packIds.length > 0 && exampleIds.length > 0,
    },
  ];
  for (const id of projectIds) checks.push(...(await projectTemplateChecks(id, schema)));
  for (const id of cardIds) checks.push(...cardTemplateChecks(id, schema));
  for (const id of packIds) checks.push(...(await packChecks({ dir: join(PACKS_DIR, id), id, emptyTemplate: join(PROJECT_TEMPLATES_DIR, 'empty'), schema, runtime, manifestChecks })));
  for (const id of exampleIds) checks.push(...(await exampleChecks(id, registered)));
  checks.push({ label: 'examples/registry.yaml lists only existing examples', ok: registered.every((id) => exampleIds.includes(id)), detail: registered.join(', ') });
  return checks;
};
