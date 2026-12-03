import { baseName, CONCEPTS_DIR, yamlFilesIn } from '@core/bundle/bundle-paths';
import { readYaml, zodFindings } from '@core/bundle/read-yaml';
import type { ConceptDef, Finding, ProjectFiles } from '@core/model';
import { ConceptFileSchema } from './concept.schema';

export type LoadedConcepts = { concepts: ConceptDef[]; findings: Finding[] };

const orderOf = (concept: ConceptDef) => concept.order ?? Number.POSITIVE_INFINITY;

export const loadConcepts = (files: ProjectFiles): LoadedConcepts => {
  const findings: Finding[] = [];
  const concepts: ConceptDef[] = [];
  for (const file of yamlFilesIn(Object.keys(files), CONCEPTS_DIR)) {
    const read = readYaml(files[file] ?? '', file);
    findings.push(...read.findings);
    if (read.findings.length) continue;
    const parsed = ConceptFileSchema.safeParse(read.value);
    if (!parsed.success) {
      findings.push(...zodFindings(file, parsed.error.issues, 'concept-invalid'));
      continue;
    }
    if (parsed.data.id !== baseName(file)) {
      findings.push({ level: 'warning', code: 'concept-id-mismatch', message: `Concept id “${parsed.data.id}” does not match its file name.`, file });
    }
    concepts.push(parsed.data);
  }
  concepts.sort((left, right) => orderOf(left) - orderOf(right) || left.name.localeCompare(right.name));
  return { concepts, findings };
};
