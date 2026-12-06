import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const TEST_SHELL_ENV = 'REQUIL_TEST_SHELL';

const works = (shell) => spawnSync(shell, ['-c', 'command -v sed >/dev/null && command -v awk >/dev/null && command -v git >/dev/null'], { encoding: 'utf8' }).status === 0;

const gitForWindowsShell = () => {
  try {
    const execPath = execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim();
    const root = resolve(execPath, '..', '..', '..');
    return [join(root, 'bin', 'sh.exe'), join(root, 'usr', 'bin', 'sh.exe')].find((file) => existsSync(file)) ?? null;
  } catch {
    return null;
  }
};

export const findShell = () => {
  const fromEnv = process.env[TEST_SHELL_ENV];
  if (fromEnv) return works(fromEnv) ? fromEnv : null;
  if (works('sh')) return 'sh';
  const candidate = process.platform === 'win32' ? gitForWindowsShell() : null;
  return candidate && works(candidate) ? candidate : null;
};

const PATH_VARIABLES = ['REQUIL_TOOL_DIR', 'REQUIL_MAP_DIR', 'REQUIL_APP_ROOT'];

const cleanEnv = (env) => {
  const base = { ...process.env };
  for (const name of PATH_VARIABLES) delete base[name];
  return { ...base, ...env };
};

export const runShell = (shell, script, args, { cwd, env = {} }) => {
  const result = spawnSync(shell, [script, ...args], { cwd, encoding: 'utf8', env: cleanEnv(env) });
  return { code: result.status, out: `${result.stdout ?? ''}${result.stderr ?? ''}` };
};
