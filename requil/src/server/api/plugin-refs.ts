import fs from 'node:fs';
import path from 'node:path';
import type { Finding, ProjectPayload } from '@core/model';

const PLUGIN_ENTRY_FILES = ['index.tsx', 'index.ts', 'index.jsx', 'index.js'];

type PluginRef = ProjectPayload['plugins'][number];

export const resolvePluginEntry = (target: string) => {
  if (!fs.existsSync(target)) return null;
  if (fs.statSync(target).isFile()) return target;
  const entry = PLUGIN_ENTRY_FILES.map((file) => path.join(target, file)).find((file) => fs.existsSync(file));
  return entry ?? null;
};

const LOGIC_ENTRY_FILES = ['rules.ts', 'rules.js'];

const hasLogicOnly = (target: string) =>
  fs.existsSync(target) && fs.statSync(target).isDirectory() && LOGIC_ENTRY_FILES.some((file) => fs.existsSync(path.join(target, file)));

export const toBrowserFsUrl = (file: string) => `/@fs/${path.resolve(file).replaceAll('\\', '/').replace(/^\/+/, '')}`;

const pluginIdOf = (pluginPath: string) => path.basename(pluginPath).replace(/\.[jt]sx?$/, '');

export const resolvePluginRefs = (projectDir: string, pluginPaths: string[]) => {
  const plugins: PluginRef[] = [];
  const findings: Finding[] = [];
  for (const pluginPath of pluginPaths) {
    const entry = resolvePluginEntry(path.resolve(projectDir, pluginPath));
    if (!entry && hasLogicOnly(path.resolve(projectDir, pluginPath))) continue;
    if (!entry) {
      findings.push({ level: 'error', code: 'plugin-not-found', message: `Nie znaleziono pluginu "${pluginPath}" (szukano pliku albo ${PLUGIN_ENTRY_FILES.join(', ')})`, file: pluginPath });
      continue;
    }
    plugins.push({ id: pluginIdOf(pluginPath), url: toBrowserFsUrl(entry) });
  }
  return { plugins, findings };
};
