import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { REPOS_LOCAL_FILE } from '@core/bundle';
import type { Finding, TrackedRepo } from '@core/model';
import { z } from '@shared/lib/zod-setup';

export const ReposLocalSchema = z.record(z.string(), z.object({ path: z.string().min(1) }));

export type ReposLocal = z.infer<typeof ReposLocalSchema>;

export type ReadReposLocal = { paths: ReposLocal; findings: Finding[] };

const invalid = (message: string): ReadReposLocal => ({
  paths: {},
  findings: [{ level: 'warning', code: 'repos-local-invalid', message: `${REPOS_LOCAL_FILE}: ${message}; the file was ignored.`, file: REPOS_LOCAL_FILE }],
});

export const readReposLocal = (dir: string, repos: TrackedRepo[]): ReadReposLocal => {
  const file = join(dir, REPOS_LOCAL_FILE);
  if (!existsSync(file)) return { paths: {}, findings: [] };
  let value: unknown;
  try {
    value = parse(readFileSync(file, 'utf8')) ?? {};
  } catch (error) {
    return invalid(error instanceof Error ? error.message : String(error));
  }
  const parsed = ReposLocalSchema.safeParse(value);
  if (!parsed.success) return invalid('expected { <repo id>: { path } }');
  const known = new Set(repos.map((repo) => repo.id));
  const findings: Finding[] = Object.keys(parsed.data)
    .filter((id) => !known.has(id))
    .map((id) => ({ level: 'warning', code: 'repos-local-unknown', message: `${REPOS_LOCAL_FILE}: “${id}” is not a tracked repository in project.yaml.`, file: REPOS_LOCAL_FILE }));
  return { paths: parsed.data, findings };
};
