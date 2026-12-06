import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildBundle } from '@core/bundle';
import { AREA_ORDER_CODE, checkAreaOrder, createPlanResolver, planAreaStage } from '@core/concepts';
import { checkProject } from '@core/views';
import { loadProject, writeAreaStage } from '@server/project-fs';
import { call, withApi } from './api-harness';
import { AREA_FILES } from './area-sample';
import { type Check, PROJECT_ID, withSample } from './sample-project';
import { STAGED_FILES } from './staged-sample';

const lines = (...parts: string[]) => `${parts.join('\n')}\n`;

const SHOP = { kind: 'step', id: 'shop' };

const read = (dir: string, file: string) => (existsSync(join(dir, file)) ? readFileSync(join(dir, file), 'utf8') : '');

const snapshot = (dir: string) => ['entities/step', 'concepts'].map((folder) => readdirSync(join(dir, folder)).map((file) => `${file}:${read(dir, `${folder}/${file}`)}`).join('|')).join('#');

const checkPlanner = (): Check[] => {
  const bundle = buildBundle(AREA_FILES, '');
  const newStage = planAreaStage(bundle, { entry: SHOP, target: { concept: 'lending', newStage: 'Sprint 1' } });
  const concept = planAreaStage(bundle, { entry: SHOP, target: { concept: 'lending' } });
  const fresh = planAreaStage(bundle, { entry: SHOP, name: 'Shop', target: { conceptName: 'Checkout' } });
  const removal = planAreaStage(bundle, { entry: SHOP, remove: true });
  const missing = planAreaStage(bundle, { entry: { kind: 'step', id: 'ghost' }, target: { concept: 'lending' } });
  const staged = planAreaStage(buildBundle({ ...STAGED_FILES, ...AREA_FILES, 'concepts/library.yaml': STAGED_FILES['concepts/library.yaml'] ?? '' }, ''), { entry: SHOP, target: { concept: 'library', stage: 'basics' } });
  return [
    {
      label: 'planAreaStage: a new stage at the end of an existing concept',
      ok: newStage.plan?.plannedBy === 'lending/sprint-1' && newStage.plan.stage?.isNew === true && newStage.plan.stages?.at(-1)?.features.length === 0,
      detail: JSON.stringify(newStage),
    },
    { label: 'planAreaStage: a concept without a stage writes the concept id', ok: concept.plan?.plannedBy === 'lending' && concept.plan.stages == null, detail: JSON.stringify(concept) },
    { label: 'planAreaStage: a new concept gets a slug id', ok: fresh.plan?.concept?.isNew === true && fresh.plan.plannedBy === 'checkout', detail: JSON.stringify(fresh) },
    { label: 'planAreaStage: an existing stage creates nothing', ok: staged.plan?.plannedBy === 'library/basics' && staged.plan.stages == null && staged.plan.isChange, detail: JSON.stringify(staged) },
    { label: 'planAreaStage: removing without an own plan is refused', ok: removal.error != null && removal.error.includes('no plan of its own'), detail: JSON.stringify(removal) },
    { label: 'planAreaStage: a step without a file is refused', ok: missing.error != null, detail: JSON.stringify(missing) },
  ];
};

const checkResolverNearest = (): Check[] => {
  const bundle = buildBundle({ ...STAGED_FILES, ...AREA_FILES, 'entities/step/receipt.md': lines('---', 'id: receipt', 'name: Receipt', 'plannedBy: library/basics', '---') }, '');
  const resolve = createPlanResolver(bundle);
  const data = (id: string) => bundle.entities.step?.find((entity) => entity.id === id)?.data;
  const plan = resolve([data('receipt'), data('pay'), data('shop')]);
  return [{ label: 'plan: an own plannedBy wins over an ancestor switch (nearest wins)', ok: plan?.source === 'plannedBy' && plan.isStart && plan.stageId === 'basics', detail: JSON.stringify(plan) }];
};

const checkOrder = (): Check[] => {
  const files = {
    ...STAGED_FILES,
    ...AREA_FILES,
    'concepts/library.yaml': STAGED_FILES['concepts/library.yaml'] ?? '',
    'entities/step/shop.md': lines('---', 'id: shop', 'name: Shop', 'plannedBy: library/reminders', 'kids: [cart, pay]', '---'),
    'entities/step/cart.md': lines('---', 'id: cart', 'name: Cart', 'plannedBy: library/basics', '---'),
    'entities/step/pay.md': lines('---', 'id: pay', 'name: Pay', 'kids: [receipt]', '---'),
  };
  const lifted = checkAreaOrder(buildBundle(files, ''));
  const libraryOnly = Object.fromEntries(Object.entries(files).filter(([file]) => file !== 'concepts/core.yaml' && file !== 'concepts/lending.yaml'));
  const underSwitch = checkAreaOrder(buildBundle({ ...libraryOnly, 'entities/step/shop.md': lines('---', 'id: shop', 'name: Shop', 'when: reminders', 'kids: [cart, pay]', '---') }, ''));
  const deeper = checkAreaOrder(
    buildBundle({ ...libraryOnly, 'entities/step/home.md': lines('---', 'id: home', 'name: Home', 'when: reminders', 'kids: [shop]', '---'), 'entities/step/shop.md': lines('---', 'id: shop', 'name: Shop', 'plannedBy: library', 'kids: [cart, pay]', '---') }, ''),
  );
  return [
    { label: 'check: a plannedBy area under a later plannedBy area is lifted, not a warning', ok: !lifted.length, detail: JSON.stringify(lifted) },
    { label: 'check: a plannedBy area under a later switch area is a warning', ok: underSwitch.length === 1 && underSwitch[0]?.code === AREA_ORDER_CODE && underSwitch[0].id === 'cart', detail: JSON.stringify(underSwitch) },
    { label: 'check: a later switch area further up still counts', ok: deeper.length === 1 && deeper[0]?.id === 'cart' && deeper[0].message.includes('step/home'), detail: JSON.stringify(deeper) },
  ];
};

const checkTemporary = (): Check[] => {
  const files = {
    ...STAGED_FILES,
    ...AREA_FILES,
    'concepts/library.yaml': STAGED_FILES['concepts/library.yaml'] ?? '',
    'entities/step/shop.md': lines('---', 'id: shop', 'name: Shop', 'temporary: library/reminders', 'kids: [cart, pay]', '---'),
    'entities/step/cart.md': lines('---', 'id: cart', 'name: Cart', 'temporary: 3', '---'),
    'entities/step/receipt.md': lines('---', 'id: receipt', 'name: Receipt', 'temporary: library/nope', '---'),
    'entities/step/admin.md': lines('---', 'id: admin', 'name: Admin', 'temporary: true', 'kids: [audit]', '---'),
  };
  const bundle = buildBundle(files, '');
  const codes = (id: string) => checkProject(bundle).filter((finding) => finding.id === id && finding.code.startsWith('temporary')).map((finding) => finding.code);
  const planned = planAreaStage(bundle, { entry: { kind: 'step', id: 'admin' }, target: { concept: 'library', stage: 'basics' }, temporary: 'library/reminders' });
  const unknown = planAreaStage(bundle, { entry: { kind: 'step', id: 'admin' }, target: { concept: 'library' }, temporary: 'library/nope' });
  const cleared = planAreaStage(bundle, { entry: { kind: 'step', id: 'admin' }, target: { concept: 'library' }, temporary: null });
  return [
    { label: 'lint: temporary with a stage and true are fine', ok: !codes('shop').length && !codes('admin').length },
    { label: 'lint: temporary that is not true or text is temporary-type', ok: codes('cart').join(',') === 'temporary-type', detail: codes('cart').join(',') },
    { label: 'lint: temporary with an unknown stage is temporary-unknown', ok: codes('receipt').join(',') === 'temporary-unknown', detail: codes('receipt').join(',') },
    { label: 'planAreaStage: temporary with an end stage', ok: planned.plan?.temporary === 'library/reminders' && planned.plan.temporaryEnd?.stageName === 'Reminders' && planned.plan.previousTemporary === true, detail: JSON.stringify(planned) },
    { label: 'planAreaStage: an unknown end stage is refused, null clears', ok: unknown.error != null && cleared.plan?.temporary == null && cleared.plan.isChange, detail: JSON.stringify(unknown) },
  ];
};

const checkWrite = () =>
  withSample((dir): Check[] => {
    const result = writeAreaStage(dir, { entry: SHOP, concept: 'lending', newStage: 'Sprint 1' });
    const lending = loadProject(dir).concepts.find((candidate) => candidate.id === 'lending');
    const step = read(dir, 'entities/step/shop.md');
    const removed = writeAreaStage(dir, { entry: SHOP, remove: true });
    return [
      { label: 'area plan write: plannedBy on the first step', ok: step.includes('plannedBy: lending/sprint-1'), detail: step },
      { label: 'area plan write: the new stage is appended with no features', ok: lending?.stages?.at(-1)?.id === 'sprint-1' && lending.stages.at(-1)?.features.length === 0 && lending.features.join(',') === 'loans,reminders', detail: JSON.stringify(lending) },
      { label: 'area plan write: the result lists the concept file and the step', ok: result.error == null && result.written.join(',') === 'concepts/lending.yaml,entities/step/shop.md', detail: JSON.stringify(result.written) },
      { label: 'area plan write: remove clears the own plannedBy', ok: removed.error == null && !read(dir, 'entities/step/shop.md').includes('plannedBy'), detail: read(dir, 'entities/step/shop.md') },
    ];
  }, AREA_FILES);

const checkNewConcept = () =>
  withSample((dir): Check[] => {
    const result = writeAreaStage(dir, { entry: SHOP, name: 'Shop', conceptName: 'Checkout', newStage: 'Stage 1' });
    const checkout = loadProject(dir).concepts.find((candidate) => candidate.id === 'checkout');
    return [
      {
        label: 'area plan write: a new concept with a new stage and no features',
        ok: result.error == null && checkout?.stages?.[0]?.id === 'stage-1' && !checkout.features.length && read(dir, 'entities/step/shop.md').includes('plannedBy: checkout/stage-1'),
        detail: JSON.stringify({ result, checkout }),
      },
    ];
  }, AREA_FILES);

const checkRefusal = () =>
  withSample((dir): Check[] => {
    const before = snapshot(dir);
    const result = writeAreaStage(dir, { entry: SHOP, concept: 'lending', stage: 'nope' });
    return [{ label: 'area plan write: an unknown stage is a 400 and writes nothing', ok: result.error != null && result.plan == null && result.status === 400 && snapshot(dir) === before, detail: JSON.stringify(result) }];
  }, AREA_FILES);

const checkRoute = () =>
  withSample(async (dir): Promise<Check[]> =>
    withApi(dir, async (base) => {
      const url = `${base}/${PROJECT_ID}/area-plan`;
      const planned = await call(url, 'POST', { entry: SHOP, concept: 'lending' });
      const refused = await call(url, 'POST', { entry: SHOP, concept: 'nope' });
      const malformed = await call(url, 'POST', { concept: 'lending' });
      return [
        { label: 'POST /area-plan: 200 and plannedBy written', ok: planned.status === 200 && read(dir, 'entities/step/shop.md').includes('plannedBy: lending'), detail: JSON.stringify(planned) },
        { label: 'POST /area-plan: an unknown concept is a 400', ok: refused.status === 400 && !!refused.body.error, detail: JSON.stringify(refused) },
        { label: 'POST /area-plan: a malformed body is a 400', ok: malformed.status === 400 },
      ];
    }),
  AREA_FILES);

export const areaStageChecks = async (): Promise<Check[]> => [
  ...checkPlanner(),
  ...checkResolverNearest(),
  ...checkOrder(),
  ...checkTemporary(),
  ...(await checkWrite()),
  ...(await checkNewConcept()),
  ...(await checkRefusal()),
  ...(await checkRoute()),
];
