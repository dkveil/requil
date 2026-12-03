import { apiChecks } from './checks-api';
import { cloneChecks } from './checks-clone';
import { gitChecks } from './checks-git';
import { type Check, createTempRoot, removeTempRoot } from './repo-fixture';

const failedRun = (label: string, error: unknown): Check[] => [{ label, ok: false, detail: error instanceof Error ? error.stack ?? error.message : String(error) }];

const runSuite = async (label: string, suite: (root: string) => Promise<Check[]>) => {
  const root = createTempRoot();
  try {
    return await suite(root);
  } catch (error) {
    return failedRun(`${label}: suite crashed`, error);
  } finally {
    removeTempRoot(root);
  }
};

export const main = async () => {
  const checks = [...(await runSuite('git', gitChecks)), ...(await runSuite('clone', cloneChecks)), ...(await runSuite('api', apiChecks))];
  for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
  const failed = checks.filter((check) => !check.ok).length;
  console.log(`RESULT: ${checks.length - failed}/${checks.length}`);
  return failed ? 1 : 0;
};
