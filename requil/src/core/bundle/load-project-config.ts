import { DEFAULT_CONDITION_KEYS, type ConditionKeys, type Finding, type ProjectConfig, type ProjectFiles } from '@core/model';
import { ProjectConfigSchema } from '@core/schema';
import { PROJECT_FILE } from './bundle-paths';
import { readYaml, zodFindings } from './read-yaml';

export type LoadedProjectConfig = { project: ProjectConfig; conditions: ConditionKeys; findings: Finding[] };

const fallbackProject = (root: string): ProjectConfig => {
  const name = root.split(/[\\/]/).filter(Boolean).pop() ?? 'project';
  return { id: name, name };
};

export const loadProjectConfig = (files: ProjectFiles, root: string): LoadedProjectConfig => {
  const text = files[PROJECT_FILE];
  if (text == null) {
    const findings: Finding[] = [{ level: 'error', code: 'project-missing', message: 'File project.yaml is missing.', file: PROJECT_FILE }];
    return { project: fallbackProject(root), conditions: DEFAULT_CONDITION_KEYS, findings };
  }
  const read = readYaml(text, PROJECT_FILE);
  const parsed = ProjectConfigSchema.safeParse(read.value);
  if (!parsed.success) {
    const findings = [...read.findings, ...zodFindings(PROJECT_FILE, parsed.error.issues, 'project-invalid')];
    return { project: fallbackProject(root), conditions: DEFAULT_CONDITION_KEYS, findings };
  }
  const conditions = { ...DEFAULT_CONDITION_KEYS, ...parsed.data.conditions };
  return { project: parsed.data, conditions, findings: read.findings };
};
