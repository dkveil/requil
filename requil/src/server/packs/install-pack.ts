import fs from 'node:fs';
import path from 'node:path';
import type { PackInstallInput, PackInstallResponse, PackPlan } from '@core/model';
import { planPackInstall, type PackWrite } from '@core/packs';
import { checkProjectDir, type ModuleRuntime } from '@server/project-check';
import { writeIndexedDocs } from '@server/project-fs';
import { loadPack } from './read-pack';
import { readProjectSnapshot } from './project-snapshot';

export type PackRunParams = {
  packsRoot: string;
  projectDir: string;
  input: PackInstallInput;
  runtime: ModuleRuntime | null;
  beforeWrite?: (files: string[]) => void;
};

export type PackRunResult =
  | { response: PackInstallResponse; error: null }
  | { response: null; plan: PackPlan | null; error: string; status: 400 | 404 | 409 };

const failure = (status: 400 | 404 | 409, error: string, plan: PackPlan | null = null): PackRunResult => ({ response: null, plan, error, status });

const writeFiles = (dir: string, writes: PackWrite[]) => {
  fs.mkdirSync(dir, { recursive: true });
  for (const write of writes) {
    const target = path.join(dir, write.path);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, write.text, 'utf8');
  }
};

const addedViews = (plan: PackPlan) => plan.added.filter((item) => item.type === 'view').map((item) => item.id);

export const runPackInstall = async ({ packsRoot, projectDir, input, runtime, beforeWrite }: PackRunParams): Promise<PackRunResult> => {
  const pack = loadPack(packsRoot, input.pack);
  if (!pack) return failure(404, `there is no pack "${input.pack}"`);
  const project = readProjectSnapshot(projectDir);
  if (typeof project === 'string') return failure(400, project);
  const options = { samples: input.samples ?? false, skipExisting: input.skipExisting ?? false };
  const { plan, writes } = planPackInstall(pack.source, project, options);
  if (input.dryRun) return { response: { plan, result: null }, error: null };
  if (!plan.ready) return failure(409, plan.refusal ?? 'the pack cannot be installed', plan);
  beforeWrite?.(writes.map((write) => path.join(projectDir, write.path)));
  writeFiles(projectDir, writes);
  const check = await checkProjectDir(projectDir, runtime);
  writeIndexedDocs(check.indexed);
  return { response: { plan, result: { files: plan.files, views: addedViews(plan), findings: check.findings } }, error: null };
};
