import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { isRecord } from '@core/data';
import type { Bundle, Entity, Finding } from '@core/model';

import type { ResolvedRepo } from './resolve-repos';

export type EvidenceFileReport = { findings: Finding[]; checked: number; skipped: Record<string, number>; unassigned: number };

type WalkContext = { entity: Entity; repos: Map<string, ResolvedRepo>; onlyRepo: ResolvedRepo | null; report: EvidenceFileReport };

const EVIDENCE_KEY = 'evidence';

const childPath = (base: string, key: string | number) => (typeof key === 'number' ? `${base}[${key}]` : base ? `${base}.${key}` : key);

const repoOf = (context: WalkContext, item: Record<string, unknown>) => {
  if (typeof item.repo === 'string') return context.repos.get(item.repo) ?? null;
  return context.onlyRepo;
};

const checkEntry = (context: WalkContext, item: Record<string, unknown>, path: string) => {
  const { report } = context;
  if (typeof item.file !== 'string' || !item.file) return;
  const repo = repoOf(context, item);
  if (!repo) {
    if (typeof item.repo !== 'string') report.unassigned += 1;
    return;
  }
  if (!repo.available || !repo.path) {
    report.skipped[repo.repo.id] = (report.skipped[repo.repo.id] ?? 0) + 1;
    return;
  }
  report.checked += 1;
  if (existsSync(join(repo.path, item.file))) return;
  const { entity } = context;
  report.findings.push({
    level: 'warning',
    code: 'evidence-file-missing',
    message: `${path}: file “${item.file}” does not exist in repository ${repo.repo.id} (${repo.path}).`,
    file: entity.file,
    kind: entity.kind,
    id: entity.id,
    path,
  });
};

const walk = (context: WalkContext, value: unknown, path: string) => {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(context, item, childPath(path, index)));
    return;
  }
  if (!isRecord(value)) return;
  for (const [key, child] of Object.entries(value)) {
    const keyPath = childPath(path, key);
    if (key === EVIDENCE_KEY && Array.isArray(child)) {
      child.forEach((item, index) => {
        if (isRecord(item)) checkEntry(context, item, childPath(childPath(keyPath, index), 'file'));
      });
      continue;
    }
    walk(context, child, keyPath);
  }
};

export const evidenceFileReport = (bundle: Bundle, resolved: ResolvedRepo[]): EvidenceFileReport => {
  const report: EvidenceFileReport = { findings: [], checked: 0, skipped: {}, unassigned: 0 };
  if (!resolved.length) return report;
  const repos = new Map(resolved.map((repo) => [repo.repo.id, repo]));
  const onlyRepo = resolved.length === 1 ? (resolved[0] ?? null) : null;
  for (const entity of Object.values(bundle.entities).flat()) walk({ entity, repos, onlyRepo, report }, entity.data, '');
  return report;
};

export const evidenceFileSummary = (report: EvidenceFileReport): string => {
  const skipped = Object.entries(report.skipped);
  const parts = [`${report.checked} checked, ${report.findings.length} missing`];
  if (skipped.length) {
    const total = skipped.reduce((sum, [, count]) => sum + count, 0);
    parts.push(`${total} skipped in repositories without a local checkout (${skipped.map(([id, count]) => `${id}: ${count}`).join(', ')})`);
  }
  if (report.unassigned) parts.push(`${report.unassigned} without repo while several repositories are tracked`);
  return `Evidence files: ${parts.join('; ')}.`;
};
