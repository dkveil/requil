import { buildBundle } from '@core/bundle';
import { AREA_ORDER_CODE, checkAreaOrder, countPlans, createPlanResolver, evidenceLines } from '@core/concepts';
import { collectEntityArea } from '@core/views';
import type { Check, SampleFiles } from './sample-project';
import { stagedFiles } from './staged-sample';

const lines = (...parts: string[]) => `${parts.join('\n')}\n`;

const step = (id: string, fields: string[] = []) => lines('---', `id: ${id}`, `name: ${id}`, ...fields, '---');

const STEP_FILES: SampleFiles = {
  'kinds/step.yaml': lines('id: step', 'name: Step', 'fields:', '  name: { type: string, required: true }', '  scope: { type: boolean }', '  kids: { type: children, kind: step }'),
  'views/map.yaml': lines('id: map', 'name: Map', 'type: tree', 'kind: step', 'children: kids', 'title: "{name}"', 'scope: { field: scope }'),
  'entities/step/_order.yaml': lines('[home, shop, cart, pay, receipt, admin, audit]'),
  'entities/step/home.md': step('home', ['kids: [shop, admin]']),
  'entities/step/shop.md': step('shop', ['when: reminders', 'kids: [cart, pay]']),
  'entities/step/cart.md': step('cart', ['state: built', 'evidence:', '  - { file: src/cart.ts, commit: abc123 }']),
  'entities/step/pay.md': step('pay', ['scope: true', 'when: search', 'kids: [receipt]']),
  'entities/step/receipt.md': step('receipt'),
  'entities/step/admin.md': step('admin', ['plannedBy: library/basics', 'kids: [audit]']),
  'entities/step/audit.md': step('audit', ['plannedBy: library/export']),
};

const bundleOf = (extra: SampleFiles = {}) => buildBundle({ ...stagedFiles(), ...STEP_FILES, ...extra }, '');

const dataOf = (bundle: ReturnType<typeof bundleOf>, id: string) => bundle.entities.step?.find((entity) => entity.id === id)?.data;

const checkResolver = (): Check[] => {
  const bundle = bundleOf();
  const resolve = createPlanResolver(bundle);
  const chain = (...ids: string[]) => ids.map((id) => dataOf(bundle, id));
  const shop = resolve(chain('shop', 'home'));
  const cart = resolve(chain('cart', 'shop', 'home'));
  const pay = resolve(chain('pay', 'shop', 'home'));
  const receipt = resolve(chain('receipt', 'pay', 'shop', 'home'));
  const admin = resolve(chain('admin', 'home'));
  const audit = resolve(chain('audit', 'admin', 'home'));
  return [
    { label: 'plan: an own switch starts an area in the stage that holds it', ok: shop?.isStart === true && shop.source === 'switch' && shop.stageId === 'reminders' && shop.label === 'Reminders', detail: JSON.stringify(shop) },
    { label: 'plan: a node without a switch inherits the nearest ancestor switch', ok: cart?.isStart === false && cart.stageId === 'reminders', detail: JSON.stringify(cart) },
    { label: 'plan: a nested own switch wins over the ancestor', ok: pay?.isStart === true && pay.stageId === 'basics' && receipt?.stageId === 'basics' && !receipt.isStart, detail: JSON.stringify(receipt) },
    { label: 'plan: plannedBy with a stage starts an area', ok: admin?.source === 'plannedBy' && admin.isStart && admin.stageId === 'basics', detail: JSON.stringify(admin) },
    { label: 'plan: plannedBy with a feature takes the stage of that feature, here none', ok: audit?.isStart === true && audit.stageId == null && audit.label === 'Library', detail: JSON.stringify(audit) },
    { label: 'plan: a node with nothing is baseline', ok: resolve(chain('home')) == null },
  ];
};

const checkCounts = (): Check[] => {
  const bundle = bundleOf();
  const resolve = createPlanResolver(bundle);
  const nodes = [
    ['shop', 'home'],
    ['cart', 'shop', 'home'],
    ['pay', 'shop', 'home'],
  ].map((ids) => ({ plan: resolve(ids.map((id) => dataOf(bundle, id))), isBuilt: ids[0] === 'cart' }));
  const [library] = countPlans(bundle.concepts, nodes);
  const summary = library?.stages.map((stage) => `${stage.stageId}:${stage.built}/${stage.nodes}`).join(',');
  return [{ label: 'countPlans: nodes and built nodes per stage in order', ok: summary === 'basics:0/1,reminders:1/2', detail: summary }];
};

const checkEvidence = (): Check[] => {
  const evidence = evidenceLines(dataOf(bundleOf(), 'cart'));
  return [{ label: 'evidenceLines: file and commit of a built node', ok: evidence.length === 1 && evidence[0]?.file === 'src/cart.ts' && evidence[0].commit === 'abc123', detail: JSON.stringify(evidence) }];
};

const checkOrder = (): Check[] => {
  const findings = checkAreaOrder(bundleOf());
  const fixed = checkAreaOrder(bundleOf({ 'entities/step/shop.md': step('shop', ['when: loans', 'kids: [cart, pay]']) }));
  const otherConcept = checkAreaOrder(
    bundleOf({ 'concepts/other.yaml': lines('id: other', 'name: Other', 'features: [digest]'), 'entities/step/shop.md': step('shop', ['when: digest', 'kids: [cart, pay]']) }),
  );
  return [
    { label: 'check: an area in an earlier stage than its parent area is a warning', ok: findings.length === 1 && findings[0]?.code === AREA_ORDER_CODE && findings[0].level === 'warning' && findings[0].id === 'pay', detail: JSON.stringify(findings) },
    { label: 'check: the same stage as the parent area is fine', ok: !fixed.length, detail: JSON.stringify(fixed) },
    { label: 'check: areas of different concepts are not compared', ok: !otherConcept.length, detail: JSON.stringify(otherConcept) },
  ];
};

const checkEntityArea = (): Check[] => {
  const area = collectEntityArea(bundleOf(), 'step', 'shop');
  return [
    {
      label: 'collectEntityArea: children up to a scope start of a tree view, nested listed',
      ok: area?.members.map((member) => member.id).join(',') === 'shop,cart' && area.nested.map((entity) => entity.id).join(',') === 'pay',
      detail: JSON.stringify(area),
    },
  ];
};

export const planCoreChecks = async (): Promise<Check[]> => [...checkResolver(), ...checkCounts(), ...checkEvidence(), ...checkOrder(), ...checkEntityArea()];
