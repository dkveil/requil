import { rmSync } from 'node:fs';
import { findReferenced } from '@core/data';
import { buildProjectIndex, edgesOf } from '@core/index';
import { checkBundle } from '@core/lint';
import { entityScope, render } from '@core/template';
import { loadProject } from '@server/project-fs';
import { writeSampleProject, type SampleFiles } from './sample-project';

type Check = { label: string; ok: boolean; detail?: string };

const TYPED_REF_FILES: SampleFiles = {
  'project.yaml': 'id: typed\nname: Odwołania typowane\n',
  'kinds/node.yaml': [
    'id: node',
    'name: Węzeł',
    'fields:',
    '  title: { type: string }',
    '  anchor: { type: string }',
    '  goto: { type: ref, kind: node, by: anchor, also: [home] }',
    '',
  ].join('\n'),
  'kinds/box.yaml': ['id: box', 'name: Pudełko', 'fields:', '  cols: { type: list, of: { type: object, fields: { name: { type: string, required: true } } } }', ''].join('\n'),
  'kinds/adder.yaml': [
    'id: adder',
    'name: Dopisuje',
    'fields:',
    '  cols: { type: map, keys: { kind: box }, of: { type: list, of: { type: object, fields: { name: { type: string, required: true } } } } }',
    '',
  ].join('\n'),
  'kinds/plan.yaml': [
    'id: plan',
    'name: Plan',
    'fields:',
    '  targets:',
    '    type: list',
    '    of: { type: object, fields: { target: { type: ref, kind: box, item: cols.name, separator: ".", loose: true } } }',
    '',
  ].join('\n'),
  'entities/node/start.md': '---\nid: start\ntitle: Początek\nanchor: entry\n---\n',
  'entities/node/jump.md': '---\nid: jump\ngoto: entry\n---\n',
  'entities/node/back.md': '---\nid: back\ngoto: home\n---\n',
  'entities/node/lost.md': '---\nid: lost\ngoto: nowhere\n---\n',
  'entities/box/b1.md': '---\nid: b1\ncols:\n  - { name: x }\n---\n',
  'entities/adder/more.md': '---\nid: more\ncols:\n  b1:\n    - { name: z }\n---\n',
  'entities/plan/p.md': [
    '---',
    'id: p',
    'targets:',
    '  - { target: b1.x }',
    '  - { target: b1.y }',
    '  - { target: b1.z }',
    '  - { target: "b1.x (fallback)" }',
    '  - { target: b1 }',
    '  - { target: wolny tekst }',
    "  - { target: '' }",
    '---',
    '',
  ].join('\n'),
};

const codesOf = (findings: { code: string; id?: string }[], code: string) => findings.filter((finding) => finding.code === code).map((finding) => finding.id ?? '');

export const checkTypedRefs = (): Check[] => {
  const dir = writeSampleProject(TYPED_REF_FILES);
  try {
    const bundle = loadProject(dir);
    const findings = checkBundle(bundle);
    const missing = codesOf(findings, 'ref-missing');
    const itemMissing = findings.filter((finding) => finding.code === 'ref-item-missing');
    const index = buildProjectIndex(bundle);
    const jumpOut = edgesOf(index, 'node/jump', { direction: 'out' }).map((edge) => edge.to);
    const backOut = edgesOf(index, 'node/back', { direction: 'out' });
    const planOut = edgesOf(index, 'plan/p', { direction: 'out' }).map((edge) => `${edge.rel} ${edge.to}`);
    const boxIn = edgesOf(index, 'box/b1', { direction: 'in' }).filter((edge) => edge.from === 'plan/p');
    const jump = bundle.entities.node?.find((entity) => entity.id === 'jump');
    const title = jump ? render('{goto.title}', { bundle, scope: entityScope(bundle, jump) }) : '';
    const referenced = findReferenced(bundle, { type: 'ref', kind: 'box', item: 'cols.name', separator: '.' }, 'b1.x');
    return [
      { label: 'ref by: brak kotwicy to jeden błąd ref-missing (also i trafienia bez znalezisk)', ok: missing.length === 1 && missing[0] === 'lost', detail: JSON.stringify(missing) },
      { label: 'ref separator: brak elementu to jedno ostrzeżenie (nakładka i tekst luźny pominięte)', ok: itemMissing.length === 1 && itemMissing[0]?.level === 'warning' && itemMissing[0].message.includes('„y”'), detail: JSON.stringify(itemMissing) },
      { label: 'indeks: by daje krawędź ref do bytu z kotwicą', ok: jumpOut.includes('node/start'), detail: jumpOut.join(', ') },
      { label: 'indeks: wartość z also nie daje krawędzi', ok: !backOut.length, detail: JSON.stringify(backOut) },
      {
        label: 'indeks: id.element daje item z #lista.klucz, tekst luźny pominięty',
        ok: planOut.includes('item box/b1#cols.x') && planOut.includes('item box/b1#cols.y') && planOut.includes('ref box/b1') && planOut.length === 4,
        detail: planOut.join(', '),
      },
      { label: 'indeks: kto wskazuje na box/b1 zawiera plan', ok: boxIn.length === 4, detail: String(boxIn.length) },
      { label: 'szablon: {goto.title} idzie po kotwicy', ok: title === 'Początek', detail: title },
      { label: 'findReferenced: id.element wskazuje byt', ok: referenced?.id === 'b1', detail: referenced?.id },
    ];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
