import type { Finding, ProjectFiles } from '@core/model';
import { baseName, EXPORTS_DIR, yamlFilesIn } from './bundle-paths';
import { readYaml } from './read-yaml';

export type LoadedExports = { exports: Record<string, unknown>; findings: Finding[] };

export const loadExports = (files: ProjectFiles): LoadedExports => {
  const exports: Record<string, unknown> = {};
  const findings: Finding[] = [];
  for (const file of yamlFilesIn(Object.keys(files), EXPORTS_DIR)) {
    const read = readYaml(files[file] ?? '', file);
    findings.push(...read.findings);
    if (!read.findings.length) exports[baseName(file)] = read.value;
  }
  return { exports, findings };
};
