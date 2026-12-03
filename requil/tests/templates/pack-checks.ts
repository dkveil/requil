import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';
import { packContentsOf } from '@core/packs';
import { readPackFiles, runPackInstall } from '@server/packs';
import type { TemplateManifest } from '@server/registry';

type Check = { label: string; ok: boolean; detail?: string };

export type ModuleLoader = (file: string) => Promise<unknown>;

type ManifestChecks = (dir: string, id: string, type: 'pack', schema: Record<string, unknown>) => { checks: Check[]; manifest: TemplateManifest | null };

type PackCheckParams = {
  dir: string;
  id: string;
  emptyTemplate: string;
  schema: Record<string, unknown>;
  runtime: { loadModule: ModuleLoader } | null;
  manifestChecks: ManifestChecks;
};

type PackManifest = Extract<TemplateManifest, { type: 'pack' }>;

const FORBIDDEN_ENTRIES = ['INDEX.md', 'FORMAT.md', 'index', 'ui', 'project.yaml', 'switches.yaml', 'concepts'];
const README_FILE = 'README.md';

const sortedContents = (contents: PackManifest['contents']) => ({
  ...contents,
  kinds: [...contents.kinds].sort(),
  cards: [...contents.cards].sort(),
  views: [...contents.views].sort(),
  plugins: [...contents.plugins].sort(),
});

const stubKind = (kind: string) => `id: ${kind}\nname: ${kind}\nidField: id\nsummary: "{name} entity of the pack test"\nfields:\n  name: { type: string, required: true }\n`;

const detailsCheck = (dir: string, manifest: PackManifest | null, label: string): Check => {
  const file = join(dir, 'details.yaml');
  if (!existsSync(file)) return { label: `${label}: details.yaml describes only the pack's kinds`, ok: true };
  const parsed = parse(readFileSync(file, 'utf8')) as Record<string, unknown> | null;
  const keys = Object.keys(parsed ?? {});
  const kinds = Object.keys((parsed?.kinds as Record<string, unknown> | undefined) ?? {});
  const foreign = kinds.filter((kind) => !manifest?.contents.kinds.includes(kind));
  return {
    label: `${label}: details.yaml describes only the pack's kinds`,
    ok: keys.length === 1 && keys[0] === 'kinds' && kinds.length > 0 && !foreign.length,
    detail: `keys ${keys.join(', ')}; foreign kinds ${foreign.join(', ')}`,
  };
};

const installCheck = async ({ dir, id, emptyTemplate, runtime }: PackCheckParams, manifest: PackManifest, label: string): Promise<Check> => {
  const root = mkdtempSync(join(tmpdir(), 'requil-pack-'));
  try {
    const project = join(root, 'project');
    cpSync(emptyTemplate, project, { recursive: true });
    rmSync(join(project, 'template.yaml'), { force: true });
    for (const kind of manifest.requires.kinds) writeFileSync(join(project, 'kinds', `${kind}.yaml`), stubKind(kind));
    const result = await runPackInstall({ packsRoot: join(dir, '..'), projectDir: project, input: { pack: id, samples: true }, runtime });
    if (result.error != null) return { label: `${label}: installs into an empty project and check gives 0 errors`, ok: false, detail: result.error };
    const findings = result.response.result?.findings ?? [];
    const errors = findings.filter((finding) => finding.level === 'error');
    return {
      label: `${label}: installs into an empty project${manifest.requires.kinds.length ? ' with its required kinds' : ''} and check gives 0 errors`,
      ok: result.response.plan.ready && !errors.length,
      detail: errors.map((finding) => `${finding.file ?? ''} ${finding.message} [${finding.code}]`).join('; '),
    };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

export const packChecks = async (params: PackCheckParams): Promise<Check[]> => {
  const { dir, id, schema } = params;
  const label = `templates/packs/${id}`;
  const { checks, manifest: raw } = params.manifestChecks(dir, id, 'pack', schema);
  const manifest = raw?.type === 'pack' ? raw : null;
  const real = packContentsOf(readPackFiles(dir));
  const declared = manifest ? sortedContents(manifest.contents) : null;
  const forbidden = FORBIDDEN_ENTRIES.filter((entry) => existsSync(join(dir, entry)));
  return [
    ...checks,
    { label: `${label}: declared contents match the files`, ok: JSON.stringify(declared) === JSON.stringify(real), detail: `declared ${JSON.stringify(declared)}, real ${JSON.stringify(real)}` },
    { label: `${label}: no project, generated or UI files`, ok: !forbidden.length, detail: forbidden.join(', ') },
    { label: `${label}: has ${README_FILE}`, ok: existsSync(join(dir, README_FILE)) },
    detailsCheck(dir, manifest, label),
    manifest ? await installCheck(params, manifest, label) : { label: `${label}: installs into an empty project`, ok: false, detail: 'no valid manifest' },
  ];
};
