import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export type Check = { label: string; ok: boolean; detail?: string };

export type Sample = { root: string; project: string; app: string; commits: string[] };

export const REPO_ID = 'web';
export const FIRST_SUBJECT = 'feat: cart screen';
export const LATER_SUBJECTS = ['feat: pay button on the cart', 'feat: receipt screen'];

const lines = (...parts: string[]) => `${parts.join('\n')}\n`;

const entity = (id: string, fields: string[]) => lines('---', `id: ${id}`, ...fields, '---');

const projectYaml = (repos: string[]) => lines('id: mapping-sample', 'name: Mapping sample', ...(repos.length ? ['repos:', ...repos] : []));

export const PROJECT_FILES: Record<string, string> = {
  'project.yaml': projectYaml([`  - { id: ${REPO_ID}, role: frontend, path: ../app, branch: main }`]),
  'switches.yaml': lines(
    'kind: feature',
    'overlays:',
    '  - id: new-actions',
    '    op: extend',
    '    source: actions',
    '    kind: screen',
    '    list: actions',
    '    impact: { group: screens, text: "New action {$entity}.{$item}" }',
    'impact:',
    '  groups:',
    '    - { id: screens, title: Screens }',
    '  scans:',
    '    - kind: screen',
    '      rules:',
    '        - { group: screens, when: "New screen {name}" }',
  ),
  'kinds/feature.yaml': lines(
    'id: feature',
    'name: Feature',
    'idField: id',
    'fields:',
    '  name: { type: string }',
    '  actions: { type: map, of: { type: list, of: { type: string } }, keys: { kind: screen } }',
  ),
  'kinds/screen.yaml': lines('id: screen', 'name: Screen', 'idField: id', 'fields:', '  name: { type: string }', '  actions: { type: list, of: { type: string } }'),
  'entities/feature/pay.md': entity('pay', ['name: Pay for the cart', 'actions:', '  cart: [pay]']),
  'entities/feature/receipt.md': entity('receipt', ['name: Receipt after paying']),
  'entities/screen/cart.md': entity('cart', ['name: Cart', 'actions: [remove]', 'state: built', 'evidence:', `  - { repo: ${REPO_ID}, file: src/cart.ts }`]),
  'entities/screen/receipt.md': entity('receipt', ['name: Receipt', 'when: receipt', 'state: planned']),
  'concepts/checkout.yaml': lines(
    'id: checkout',
    'name: Checkout',
    'status: in-progress',
    'features: [pay, receipt]',
    'stages:',
    '  - { id: payment, name: Payment, features: [pay] }',
    '  - { id: after, name: After payment, features: [receipt] }',
  ),
};

export const writeFiles = (dir: string, files: Record<string, string>) => {
  for (const [file, text] of Object.entries(files)) {
    const target = join(dir, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text, 'utf8');
  }
};

const git = (cwd: string, args: string[]) =>
  execFileSync('git', ['-c', 'user.name=Mapping Test', '-c', 'user.email=mapping@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...args], { cwd, encoding: 'utf8' }).trim();

export const commitFile = (app: string, file: string, subject: string) => {
  writeFiles(app, { [file]: `export const marker = ${JSON.stringify(subject)};\n` });
  git(app, ['add', '-A']);
  git(app, ['commit', '-q', '-m', subject]);
  return git(app, ['rev-parse', 'HEAD']);
};

const initApp = (app: string) => {
  mkdirSync(app, { recursive: true });
  git(app, ['init', '-q', '-b', 'main']);
  const first = commitFile(app, 'src/cart.ts', FIRST_SUBJECT);
  const second = commitFile(app, 'src/pay-button.ts', LATER_SUBJECTS[0] ?? '');
  const third = commitFile(app, 'src/receipt.ts', LATER_SUBJECTS[1] ?? '');
  return [first, second, third];
};

export const withSample = async <T>(run: (sample: Sample) => T | Promise<T>, files: Record<string, string> = PROJECT_FILES): Promise<T> => {
  const root = mkdtempSync(join(tmpdir(), 'requil-mapping-'));
  const project = join(root, 'project');
  const app = join(root, 'app');
  try {
    writeFiles(project, files);
    const commits = initApp(app);
    return await run({ root, project, app, commits });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

export const withProjectYaml = (repos: string[]) => ({ ...PROJECT_FILES, 'project.yaml': projectYaml(repos) });
