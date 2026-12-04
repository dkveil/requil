import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { TOOL_ROOT } from '../support/paths.mjs';
import { FLOW_VIEW, GROUPS_PROJECT, PLAIN_PROJECT } from './fixture-projects.mjs';
import { check, readView } from './page-helpers.mjs';

const runCli = promisify(execFile);
const TOO_LONG = 'x'.repeat(41);

const send = async (url, path, method, body) => {
  const response = await fetch(`${url}${path}`, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
};

const cliCheck = async (dir) => {
  const result = await runCli(process.execPath, ['bin/requil.mjs', 'check', dir, '--no-write'], { cwd: TOOL_ROOT }).then(
    ({ stdout }) => ({ code: 0, out: stdout }),
    (error) => ({ code: error.code ?? 1, out: `${error.stdout ?? ''}${error.stderr ?? ''}` }),
  );
  return result;
};

export const apiChecks = async (url, projects) => {
  const base = `/api/projects/${PLAIN_PROJECT.id}/views`;
  const before = await readView(projects, PLAIN_PROJECT.id, 'home');
  const blank = await send(url, `${base}/home`, 'PATCH', { tabGroup: '   ' });
  const long = await send(url, `${base}/home`, 'PATCH', { tabGroup: TOO_LONG });
  const missing = await send(url, `${base}/nothing-here`, 'PATCH', { tabGroup: 'Docs' });
  const unknownGroup = await send(url, base, 'PATCH', { tabGroup: 'No such group', to: 'Other' });
  const groupsBase = `/api/projects/${GROUPS_PROJECT.id}/views`;
  await send(url, `${groupsBase}/home`, 'PATCH', { tabGroup: 'Pair' });
  await send(url, `${groupsBase}/faq`, 'PATCH', { tabGroup: 'Pair' });
  const badRename = await send(url, groupsBase, 'PATCH', { tabGroup: 'Pair', to: TOO_LONG });
  const pairFiles = await Promise.all(['home', 'faq'].map((id) => readView(projects, GROUPS_PROJECT.id, id)));
  const after = await readView(projects, PLAIN_PROJECT.id, 'home');
  await send(url, `${base}/notes`, 'PATCH', { name: 'Field notes', tabGroup: 'Docs' });
  const flowGrouped = await readView(projects, PLAIN_PROJECT.id, 'notes');
  await send(url, `${base}/notes`, 'PATCH', { name: 'Notes', tabGroup: null });
  const flowRestored = await readView(projects, PLAIN_PROJECT.id, 'notes');
  const flowExpected = FLOW_VIEW.replace('name: Notes\ntype: html\n', 'name: Field notes\ntype: html\ntabGroup: Docs\n');
  const invalidDir = join(projects, 'tabs-invalid');
  await mkdir(join(invalidDir, 'views'), { recursive: true });
  await writeFile(join(invalidDir, 'project.yaml'), 'id: tabs-invalid\nname: Invalid group\nviews: [page]\n', 'utf8');
  await writeFile(join(invalidDir, 'views', 'page.yaml'), 'id: page\nname: Page\ntype: html\ntabGroup: "  "\n', 'utf8');
  const cli = await cliCheck(invalidDir);
  return [
    check('validation: a blank group is refused with 400', blank.status === 400 && /name/.test(blank.body.error ?? ''), JSON.stringify(blank)),
    check('validation: a group over 40 characters is refused with 400', long.status === 400, JSON.stringify(long)),
    check('validation: an unknown view gives 404', missing.status === 404, JSON.stringify(missing)),
    check('validation: renaming a group that does not exist gives 404', unknownGroup.status === 404, JSON.stringify(unknownGroup)),
    check('validation: an invalid new group name changes no member file', badRename.status === 400 && pairFiles.every((text) => text.includes('tabGroup: Pair\n')), JSON.stringify(badRename)),
    check('validation: refused writes leave the file as it was', before === after),
    check('rename and group in one write keep the rest of the file byte for byte', flowGrouped === flowExpected, JSON.stringify(flowGrouped)),
    check('clearing the group restores the original file', flowRestored === FLOW_VIEW, JSON.stringify(flowRestored)),
    check('validation: check reports a blank tabGroup in a view file', cli.code === 1 && cli.out.includes('tabGroup'), cli.out.trim().split('\n').slice(-3).join(' | ')),
  ];
};
