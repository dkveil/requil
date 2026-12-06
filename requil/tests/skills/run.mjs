import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cacheChecks } from './cache-checks.mjs';
import { installChecks } from './install-checks.mjs';
import { launcherChecks } from './launcher-checks.mjs';

const root = mkdtempSync(join(tmpdir(), 'requil-skills-'));

const run = async () => {
  mkdirSync(join(root, 'project'));
  mkdirSync(join(root, 'home'));
  return [...installChecks(root), ...launcherChecks(root), ...(await cacheChecks(root))];
};

run()
  .then((checks) => {
    for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
    const failed = checks.filter((check) => !check.ok).length;
    console.log(`RESULT: ${checks.length - failed}/${checks.length}`);
    return failed ? 1 : 0;
  })
  .catch((error) => {
    console.error(error);
    return 1;
  })
  .then((code) => {
    rmSync(root, { recursive: true, force: true });
    process.exit(code);
  });
