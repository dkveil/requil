import { rmSync } from 'node:fs';

import type { CliRuntime } from '@cli/cli-runtime.types';
import { pluginFindings } from '@cli/commands/plugin-findings';
import { loadProject } from '@server/project-fs';

import { writeSampleProject } from './sample-project';

type Check = { label: string; ok: boolean; detail?: string };

const RULES_FILE = [
  "import type { Importer } from '@core/model';",
  '',
  "const run: Importer['run'] = async () => ({ entities: [], missing: [], findings: [] });",
  '',
  "export const importers: Importer[] = [{ id: 'changelog', title: 'Changelog', describe: () => ({ reads: [], produces: [] }), run }];",
  '',
].join('\n');

const IMPORTER_FILES = {
  'project.yaml': [
    'id: importers',
    'name: Importers',
    'plugins: [plugins/schema-import]',
    'importers:',
    '  - { plugin: schema-import, id: changelog, sourceRoot: ../code }',
    '  - { plugin: schema-import, id: routes, sourceRoot: ../code }',
    '  - { plugin: missing, id: changelog, sourceRoot: ../code }',
    '',
  ].join('\n'),
  'plugins/schema-import/rules.ts': RULES_FILE,
};

const BROKEN_FILES = { 'project.yaml': 'id: importers\nname: Importers\nimporters:\n  - { plugin: x, id: y }\n' };

export const checkImporterRefs = async (runtime: CliRuntime | null): Promise<Check[]> => {
  const dir = writeSampleProject(IMPORTER_FILES);
  const broken = writeSampleProject(BROKEN_FILES);
  try {
    const findings = await pluginFindings(loadProject(dir), dir, runtime);
    const codes = findings.map((finding) => `${finding.level}:${finding.code}`).sort();
    const brokenFindings = loadProject(broken).findings.filter((finding) => finding.code === 'project-invalid');
    const expected = ['warning:importer-missing', 'warning:importer-plugin-missing'];
    return [
      { label: 'importers: a missing plugin and a missing importer are two warnings', ok: !!runtime && JSON.stringify(codes) === JSON.stringify(expected), detail: JSON.stringify(codes) },
      { label: 'importers: an entry without sourceRoot is a project.yaml schema error', ok: brokenFindings.some((finding) => finding.level === 'error' && /sourceRoot/.test(`${finding.message}`)), detail: JSON.stringify(brokenFindings) },
    ];
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(broken, { recursive: true, force: true });
  }
};
