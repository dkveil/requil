import { PROJECT_FILE } from '@core/bundle/bundle-paths';
import type { Bundle, Finding } from '@core/model';

export const checkRepos = (bundle: Bundle): Finding[] => {
  const seen = new Set<string>();
  const findings: Finding[] = [];
  for (const repo of bundle.project.repos ?? []) {
    if (seen.has(repo.id)) {
      findings.push({ level: 'error', code: 'repo-duplicate', message: `Repository id “${repo.id}” is declared more than once in repos.`, file: PROJECT_FILE });
    }
    seen.add(repo.id);
  }
  return findings;
};
