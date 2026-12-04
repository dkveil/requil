import { SAMPLE_FILES, type SampleFiles } from './sample-project';

const lines = (...parts: string[]) => `${parts.join('\n')}\n`;

const step = (id: string, fields: string[] = []) => lines('---', `id: ${id}`, `name: ${id[0]?.toUpperCase()}${id.slice(1)}`, ...fields, '---');

export const AREA_FILES: SampleFiles = {
  ...SAMPLE_FILES,
  'kinds/step.yaml': lines('id: step', 'name: Step', 'fields:', '  name: { type: string, required: true }', '  scope: { type: boolean }', '  kids: { type: children, kind: step }'),
  'entities/step/_order.yaml': lines('[home, shop, cart, pay, receipt, admin, audit]'),
  'entities/step/home.md': step('home', ['kids: [shop, admin]']),
  'entities/step/shop.md': step('shop', ['kids: [cart, pay]']),
  'entities/step/cart.md': step('cart', ['when: export']),
  'entities/step/pay.md': step('pay', ['scope: true', 'when: reminders', 'kids: [receipt]']),
  'entities/step/receipt.md': step('receipt'),
  'entities/step/admin.md': step('admin', ['when: search', 'kids: [audit]']),
  'entities/step/audit.md': step('audit', ['when: ghost']),
};

export const REQUIRED_FILES: SampleFiles = {
  ...AREA_FILES,
  'kinds/feature.yaml': `${AREA_FILES['kinds/feature.yaml']}  group: { type: string, required: true }\n`,
};

export type AreaStep = { id: string; when?: string; scope?: boolean; kids?: AreaStep[] };

export const AREA_TREE: AreaStep = {
  id: 'shop',
  kids: [{ id: 'cart', when: 'export' }, { id: 'pay', when: 'reminders', scope: true, kids: [{ id: 'receipt' }] }],
};

export const ADMIN_TREE: AreaStep = { id: 'admin', when: 'search', kids: [{ id: 'audit', when: 'ghost' }] };
