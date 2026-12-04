import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createAreaConcept, loadProject } from '@server/project-fs';
import { call, withApi } from './api-harness';
import { AREA_FILES, REQUIRED_FILES } from './area-sample';
import { type Check, PROJECT_ID, withSample } from './sample-project';

const SHOP_INPUT = {
  name: 'Shop flow',
  entry: { kind: 'step', id: 'shop' },
  members: [
    { kind: 'step', id: 'shop' },
    { kind: 'step', id: 'cart', when: 'export' },
  ],
};

const ADMIN_INPUT = { name: 'Administration', entry: { kind: 'step', id: 'admin' }, members: [{ kind: 'step', id: 'admin' }, { kind: 'step', id: 'audit' }] };

const read = (dir: string, file: string) => (existsSync(join(dir, file)) ? readFileSync(join(dir, file), 'utf8') : '');

const snapshot = (dir: string) =>
  ['entities/feature', 'entities/step', 'concepts'].map((folder) => readdirSync(join(dir, folder)).map((file) => `${file}:${read(dir, `${folder}/${file}`)}`).join('|')).join('#');

const checkNewSwitch = () =>
  withSample((dir): Check[] => {
    const result = createAreaConcept(dir, SHOP_INPUT);
    const bundle = loadProject(dir);
    const concept = bundle.concepts.find((candidate) => candidate.id === result.id);
    const core = bundle.concepts.find((candidate) => candidate.id === 'core');
    const feature = read(dir, 'entities/feature/shop-flow.md');
    return [
      { label: 'area write: the switch entity with name and default on', ok: feature.includes('name: Shop flow') && feature.includes('default: true'), detail: feature },
      { label: 'area write: the switch is appended to _order.yaml', ok: /(theme-dark, shop-flow \]|- shop-flow)\s*$/.test(read(dir, 'entities/feature/_order.yaml')), detail: read(dir, 'entities/feature/_order.yaml') },
      { label: 'area write: the condition on the first step', ok: read(dir, 'entities/step/shop.md').includes('when: shop-flow'), detail: read(dir, 'entities/step/shop.md') },
      { label: 'area write: the concept holds the area switch and the joining one', ok: concept?.features.join(',') === 'shop-flow,export', detail: JSON.stringify(concept) },
      { label: 'area write: the joining switch left its old concept', ok: !core?.features.includes('export'), detail: JSON.stringify(core?.features) },
      { label: 'area write: the result lists the written files', ok: result.error == null && result.written.join(',') === 'entities/feature/shop-flow.md,entities/feature/_order.yaml,entities/step/shop.md,concepts/shop-flow.yaml', detail: JSON.stringify(result.written) },
    ];
  }, AREA_FILES);

const checkExistingSwitch = () =>
  withSample((dir): Check[] => {
    const before = read(dir, 'entities/step/admin.md');
    const result = createAreaConcept(dir, { ...ADMIN_INPUT, concept: 'lending', newStage: 'Sprint 2' });
    const lending = loadProject(dir).concepts.find((candidate) => candidate.id === 'lending');
    return [
      { label: 'area write: an existing switch creates no entity and leaves the step alone', ok: !existsSync(join(dir, 'entities/feature/administration.md')) && read(dir, 'entities/step/admin.md') === before },
      {
        label: 'area write: an existing concept gets the switch in a new stage at the end',
        ok: result.error == null && result.stageId === 'sprint-2' && lending?.features.includes('search') === true && lending.stages?.at(-1)?.features.join(',') === 'search',
        detail: JSON.stringify(lending),
      },
    ];
  }, AREA_FILES);

const checkRefusal = () =>
  withSample((dir): Check[] => {
    const before = snapshot(dir);
    const result = createAreaConcept(dir, SHOP_INPUT);
    return [
      { label: 'area write: a missing required switch field is a 400 naming the field', ok: result.error != null && result.status === 400 && result.error.includes('group'), detail: JSON.stringify(result) },
      { label: 'area write: a refusal writes nothing', ok: snapshot(dir) === before },
    ];
  }, REQUIRED_FILES);

const checkRoute = () =>
  withSample(async (dir): Promise<Check[]> =>
    withApi(dir, async (base) => {
      const url = `${base}/${PROJECT_ID}/concepts-from-area`;
      const created = await call(url, 'POST', SHOP_INPUT);
      const refused = await call(url, 'POST', { ...ADMIN_INPUT, concept: 'nope' });
      const malformed = await call(url, 'POST', { name: 'x' });
      return [
        { label: 'POST /concepts-from-area: 201 with the concept id', ok: created.status === 201 && created.body.id === 'shop-flow', detail: JSON.stringify(created) },
        { label: 'POST /concepts-from-area: unknown concept is a 400', ok: refused.status === 400 && !!refused.body.error, detail: JSON.stringify(refused) },
        { label: 'POST /concepts-from-area: a malformed body is a 400', ok: malformed.status === 400 },
      ];
    }),
  AREA_FILES);

export const areaServerChecks = async (): Promise<Check[]> => [...(await checkNewSwitch()), ...(await checkExistingSwitch()), ...(await checkRefusal()), ...(await checkRoute())];
