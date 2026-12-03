import type { Finding, KindDef, ProjectFiles } from '@core/model';
import { KindDefSchema } from '@core/schema';
import { baseName, KINDS_DIR, yamlFilesIn } from './bundle-paths';
import { readYaml, zodFindings } from './read-yaml';

export type LoadedKinds = { kinds: Record<string, KindDef>; findings: Finding[] };

export const loadKinds = (files: ProjectFiles): LoadedKinds => {
  const kinds: Record<string, KindDef> = {};
  const findings: Finding[] = [];
  for (const file of yamlFilesIn(Object.keys(files), KINDS_DIR)) {
    const read = readYaml(files[file] ?? '', file);
    findings.push(...read.findings);
    if (read.findings.length) continue;
    const parsed = KindDefSchema.safeParse(read.value);
    if (!parsed.success) {
      findings.push(...zodFindings(file, parsed.error.issues, 'kind-invalid'));
      continue;
    }
    const kind = parsed.data;
    if (kind.id !== baseName(file)) {
      findings.push({ level: 'error', code: 'kind-id-mismatch', message: `id rodzaju „${kind.id}” nie zgadza się z nazwą pliku.`, file, kind: kind.id });
    }
    if (kinds[kind.id]) {
      findings.push({ level: 'error', code: 'kind-duplicate', message: `Rodzaj „${kind.id}” zdefiniowany więcej niż raz.`, file, kind: kind.id });
      continue;
    }
    kinds[kind.id] = kind;
  }
  return { kinds, findings };
};
