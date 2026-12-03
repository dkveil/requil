import type { Bundle, Finding } from '@core/model';
import { evidenceFileReport, evidenceFileSummary, resolveRepos } from '@server/repos';

export type RepoCheck = { findings: Finding[]; info: string | null };

export const repoFindings = (bundle: Bundle): RepoCheck => {
  const resolved = resolveRepos(bundle);
  if (!resolved.repos.length) return { findings: resolved.findings, info: null };
  const report = evidenceFileReport(bundle, resolved.repos);
  return { findings: [...resolved.findings, ...report.findings], info: evidenceFileSummary(report) };
};
