import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { API_PROJECT_ID } from './fixture-project.mjs';

const check = (label, ok, detail = '') => ({ label, ok, detail });

const read = (dir, path) => (existsSync(join(dir, path)) ? readFileSync(join(dir, path), 'utf8') : null);

const call = async (base, path, method, body) => {
  const response = await fetch(`${base}/api/projects/${API_PROJECT_ID}/${path}`, {
    method,
    headers: body == null ? {} : { 'content-type': 'application/json' },
    body: body == null ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
};

const EXPECTED_TASK = '---\nid: paint-the-fence\ntitle: Paint the fence\nstatus: todo\nowner: Ben\n---\n';
const EXPECTED_SECTION_TASK = '---\nid: mulch\ntitle: Mulch the paths\nnotes:\n---\n\n## Notes\n\nUse the bark from [[task/plan-beds]].\n';
const EXPECTED_NOTE = '---\nid: seed-swap\ntitle: Seed swap\n---\n\nBring spare seeds, see [[task/buy-seeds]].\n';

const createChecks = async (base, dir) => {
  const orderBefore = read(dir, 'entities/task/_order.yaml');
  const created = await call(base, 'entities/task', 'POST', { data: { title: 'Paint the fence', status: 'todo', owner: 'Ben', size: '' } });
  const again = await call(base, 'entities/task', 'POST', { data: { title: 'Paint the fence' } });
  const sectioned = await call(base, 'entities/task', 'POST', { id: 'mulch', data: { title: 'Mulch the paths', notes: 'Use the bark from [[task/plan-beds]].' } });
  const note = await call(base, 'entities/note', 'POST', { data: { title: 'Seed swap', content: 'Bring spare seeds, see [[task/buy-seeds]].' } });
  const order = read(dir, 'entities/task/_order.yaml');
  return [
    check('api create: 201 with an id derived from the title', created.status === 201 && created.body.id === 'paint-the-fence', JSON.stringify(created)),
    check('api create: the file bytes match the format writer (frontmatter in field order, blanks dropped)', read(dir, 'entities/task/paint-the-fence.md') === EXPECTED_TASK, JSON.stringify(read(dir, 'entities/task/paint-the-fence.md'))),
    check('api create: a repeated title gets a unique id', again.status === 201 && again.body.id === 'paint-the-fence-2', JSON.stringify(again)),
    check('api create: an explicit id and a section field go to the body', sectioned.status === 201 && read(dir, 'entities/task/mulch.md') === EXPECTED_SECTION_TASK, JSON.stringify(read(dir, 'entities/task/mulch.md'))),
    check('api create: a body field kind writes the Markdown body', note.status === 201 && read(dir, 'entities/note/seed-swap.md') === EXPECTED_NOTE, JSON.stringify(read(dir, 'entities/note/seed-swap.md'))),
    check('api create: ids are appended to _order.yaml', order === `${orderBefore}- paint-the-fence\n- paint-the-fence-2\n- mulch\n`, JSON.stringify(order)),
  ];
};

const refusalChecks = async (base, dir) => {
  const orderBefore = read(dir, 'entities/task/_order.yaml');
  const missing = await call(base, 'entities/task', 'POST', { id: 'no-title', data: { status: 'todo' } });
  const badEnum = await call(base, 'entities/task', 'POST', { id: 'bad-enum', data: { title: 'Bad enum', status: 'later' } });
  const badRef = await call(base, 'entities/task', 'POST', { id: 'bad-ref', data: { title: 'Bad ref', feature: 'nope' } });
  const conflict = await call(base, 'entities/task', 'POST', { id: 'plan-beds', data: { title: 'Again' } });
  const badId = await call(base, 'entities/task', 'POST', { id: '../escape', data: { title: 'Escape' } });
  const unknownKind = await call(base, 'entities/tool', 'POST', { data: { title: 'Rake' } });
  const nothingWritten = ['no-title', 'bad-enum', 'bad-ref'].every((id) => read(dir, `entities/task/${id}.md`) == null) && read(dir, 'entities/task/_order.yaml') === orderBefore;
  return [
    check('api create: a missing required field is refused with 400', missing.status === 400 && /required/.test(missing.body.error ?? '') && missing.body.findings?.[0]?.code === 'required', JSON.stringify(missing)),
    check('api create: an enum value off the list is refused', badEnum.status === 400 && badEnum.body.findings?.some((finding) => finding.code === 'enum-value'), JSON.stringify(badEnum)),
    check('api create: an unknown reference is refused', badRef.status === 400 && badRef.body.findings?.some((finding) => finding.code === 'ref-missing'), JSON.stringify(badRef)),
    check('api create: an existing id is a 409 conflict', conflict.status === 409, JSON.stringify(conflict)),
    check('api create: an invalid id and an unknown kind are refused', badId.status === 400 && unknownKind.status === 404, `${JSON.stringify(badId)} ${JSON.stringify(unknownKind)}`),
    check('api create: refused requests write nothing', nothingWritten),
  ];
};

const deleteChecks = async (base, dir) => {
  const guarded = await call(base, 'entities/task/plan-beds', 'DELETE');
  const stillThere = read(dir, 'entities/task/plan-beds.md') != null;
  const forced = await call(base, 'entities/task/plan-beds?force=true', 'DELETE');
  const free = await call(base, 'entities/task/sort-tools', 'DELETE');
  const missing = await call(base, 'entities/task/sort-tools', 'DELETE');
  const order = read(dir, 'entities/task/_order.yaml') ?? '';
  return [
    check('api delete: refused with 409 while other entities link to it, listing them', guarded.status === 409 && JSON.stringify(guarded.body.referrers) === '["note/first-meeting","task/mulch"]' && stillThere, JSON.stringify(guarded)),
    check('api delete: force deletes the file and its _order.yaml line', forced.status === 200 && read(dir, 'entities/task/plan-beds.md') == null && !order.includes('plan-beds'), JSON.stringify(forced)),
    check('api delete: an entity nobody links to goes at once; a second delete is 404', free.status === 200 && missing.status === 404 && !order.includes('sort-tools'), `${free.status} ${missing.status}`),
  ];
};

export const apiChecks = async (base, dir) => [...(await createChecks(base, dir)), ...(await refusalChecks(base, dir)), ...(await deleteChecks(base, dir))];
