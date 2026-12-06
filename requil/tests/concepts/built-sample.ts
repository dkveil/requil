import type { SampleFiles } from './sample-project';
import { stagedFiles } from './staged-sample';

const lines = (...parts: string[]) => `${parts.join('\n')}\n`;

const step = (id: string, fields: string[] = []) => lines('---', `id: ${id}`, `name: ${id[0]?.toUpperCase()}${id.slice(1)}`, ...fields, '---');

const BUILT = ['state: built', 'evidence:', '  - { file: src/cart.tsx }'];

export const builtFiles = (extra: SampleFiles = {}): SampleFiles => {
  const staged = stagedFiles();
  return {
    ...staged,
    'project.yaml': lines('id: built-sample', 'name: Built sample', 'views: [flows]'),
    'views/flows.yaml': lines('id: flows', 'name: Flows', 'type: tree', 'kind: step', 'children: kids', 'title: "{name}"'),
    'kinds/step.yaml': lines('id: step', 'name: Step', 'fields:', '  name: { type: string, required: true }', '  kids: { type: children, kind: step }'),
    'entities/step/_order.yaml': lines('[home, shop, cart, pay, admin, audit, gate]'),
    'entities/step/home.md': step('home', ['kids: [shop, admin]']),
    'entities/step/shop.md': step('shop', ['plannedBy: library/basics', 'kids: [cart, pay, gate]']),
    'entities/step/cart.md': step('cart', BUILT),
    'entities/step/pay.md': step('pay'),
    'entities/step/gate.md': step('gate', ['temporary: library/reminders']),
    'entities/step/admin.md': step('admin', ['plannedBy: library', 'kids: [audit]']),
    'entities/step/audit.md': step('audit', ['plannedBy: library/basics']),
    ...extra,
  };
};
