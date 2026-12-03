import { findingsOfIndex } from '@core/index';
import type { Bundle, Finding } from '@core/model';
import { checkProject } from '@core/views';
import { indexProject, loadProject, type IndexedProject } from '@server/project-fs';
import { registerFeatureViewChecks } from './config-findings';
import type { ModuleRuntime } from './module-runtime.types';
import { pluginFindings } from './plugin-findings';
import { repoFindings } from './repo-findings';

export type ProjectCheck = { bundle: Bundle; indexed: IndexedProject; findings: Finding[]; repoInfo: string | null };

export const checkProjectDir = async (dir: string, runtime: ModuleRuntime | null): Promise<ProjectCheck> => {
  registerFeatureViewChecks();
  const bundle = loadProject(dir);
  const indexed = indexProject(bundle);
  const repos = repoFindings(bundle);
  const findings = [...checkProject(bundle), ...findingsOfIndex(indexed.index), ...(await pluginFindings(bundle, dir, runtime)), ...repos.findings];
  return { bundle, indexed, findings, repoInfo: repos.info };
};
