import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { TOOL_ROOT } from '../support/paths.mjs';

const requil = (...args) => {
  const result = spawnSync(process.execPath, [join(TOOL_ROOT, 'bin/requil.mjs'), ...args], { cwd: TOOL_ROOT, encoding: 'utf8' });
  return { code: result.status, out: `${result.stdout}${result.stderr}` };
};

const check = (label, ok, detail = '') => ({ label, ok, detail });

const EXPECTED_TASK = '---\nid: weed-the-beds\ntitle: Weed the beds\nstatus: doing\nowner: Cleo\nsize: 3\n---\n';

export const cliChecks = (dir) => {
  const created = requil('entity', 'new', dir, 'task', '--set', 'title=Weed the beds', '--set', 'status=doing', '--set', 'owner=Cleo', '--set', 'size=3');
  const file = existsSync(join(dir, 'entities/task/weed-the-beds.md')) ? readFileSync(join(dir, 'entities/task/weed-the-beds.md'), 'utf8') : '';
  const invalid = requil('entity', 'new', dir, 'task', '--set', 'status=later');
  const conflict = requil('entity', 'new', dir, 'task', '--id', 'buy-seeds', '--set', 'title=Again');
  const unknownKind = requil('entity', 'new', dir, 'tool', '--set', 'title=Rake');
  const badFlag = requil('entity', 'new', dir, 'task', '--sett', 'title=Typo');
  const checkedAfterNew = requil('check', dir);
  const guarded = requil('entity', 'rm', dir, 'task/plan-beds');
  const keptWhileGuarded = existsSync(join(dir, 'entities/task/plan-beds.md'));
  const forced = requil('entity', 'rm', dir, 'task/plan-beds', '--force');
  const missing = requil('entity', 'rm', dir, 'task/plan-beds');
  const checkedAfterForce = requil('check', dir);
  return [
    check('cli entity new: exit 0 and the file in field order', created.code === 0 && file === EXPECTED_TASK && created.out.includes('Created task/weed-the-beds'), `${created.out} ${JSON.stringify(file)}`),
    check('cli entity new: validation errors exit 1 with the findings', invalid.code === 1 && invalid.out.includes('[required]') && invalid.out.includes('[enum-value]'), invalid.out),
    check('cli entity new: an existing id, an unknown kind and an unknown flag exit 1', conflict.code === 1 && unknownKind.code === 1 && badFlag.code === 1 && badFlag.out.includes('--set'), `${conflict.out} | ${unknownKind.out} | ${badFlag.out}`),
    check('cli entity rm: refused with exit 1 while referenced, naming the referrer', guarded.code === 1 && guarded.out.includes('note/first-meeting') && keptWhileGuarded, guarded.out),
    check('cli entity rm --force: exit 0; a missing entity exits 1', forced.code === 0 && !existsSync(join(dir, 'entities/task/plan-beds.md')) && missing.code === 1, `${forced.out} | ${missing.out}`),
    check('cli check: clean after entity new, the forced delete leaves exactly the broken link', checkedAfterNew.out.includes('Errors: 0, warnings: 0.') && checkedAfterForce.out.includes('[link-missing]') && checkedAfterForce.out.includes('Errors: 1,'), `${checkedAfterNew.out.slice(-200)} | ${checkedAfterForce.out.slice(-300)}`),
  ];
};
