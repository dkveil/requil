import { commandChecks } from './checks-commands';
import { modelChecks } from './checks-model';
import { syncFolderChecks } from './checks-sync-folder';

export const main = async () => {
  const checks = [...(await modelChecks()), ...(await commandChecks()), ...(await syncFolderChecks())];
  for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
  const failed = checks.filter((check) => !check.ok).length;
  console.log(`RESULT: ${checks.length - failed}/${checks.length}`);
  return failed ? 1 : 0;
};
