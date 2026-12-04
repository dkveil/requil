import { installChecks } from './checks-install';
import { includeChecks } from './checks-includes';
import { checkMergeHelpers } from './checks-merge';
import type { ModuleRuntime } from './pack-fixtures';
import { surfaceChecks } from './checks-surfaces';

export const main = async (_args: string[] = [], runtime: ModuleRuntime | null = null) => {
  const checks = [...checkMergeHelpers(), ...(await installChecks(runtime)), ...(await includeChecks()), ...(await surfaceChecks())];
  for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
  const failed = checks.filter((check) => !check.ok).length;
  console.log(`RESULT: ${checks.length - failed}/${checks.length}`);
  return failed ? 1 : 0;
};
