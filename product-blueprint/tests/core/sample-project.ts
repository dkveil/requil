import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export type SampleFiles = Record<string, string>;

export const SWITCH_KIND_FILE = ['id: toggle', 'name: Przełącznik', 'fields:', '  name: { type: string }', '  requires: { type: list, of: { type: ref, kind: toggle } }', ''].join('\n');

export const CYCLE_FILES: SampleFiles = {
  'project.yaml': 'id: sample\nname: Próbka\n',
  'switches.yaml': 'kind: toggle\n',
  'kinds/toggle.yaml': SWITCH_KIND_FILE,
  'entities/toggle/a.md': '---\nid: a\nname: A\nrequires: [b]\n---\n',
  'entities/toggle/b.md': '---\nid: b\nname: B\nrequires: [c]\n---\n',
  'entities/toggle/c.md': '---\nid: c\nname: C\nrequires: [a]\n---\n',
  'entities/toggle/d.md': '---\nid: d\nname: D\nrequires: [a]\n---\n',
  'entities/toggle/_order.yaml': '[a, b, c, d]\n',
};

export const writeSampleProject = (files: SampleFiles, dir = mkdtempSync(join(tmpdir(), 'blueprint-core-'))): string => {
  for (const [file, text] of Object.entries(files)) {
    const target = join(dir, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text, 'utf8');
  }
  return dir;
};
