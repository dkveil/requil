import fs from 'node:fs';
import path from 'node:path';
import type { Bundle, Finding, PluginLogic } from '@core/model';
import { resolvePluginEntry } from '@server/api/plugin-refs';
import { parseBlueprintPlugin, parsePluginLogic } from '@shared/plugins/plugin.schema';
import type { CliRuntime } from '../cli-runtime.types';
import { importerFindings, type KnownPlugin } from './importer-findings';
import { runPluginRule } from './plugin-rule-findings';

const LOGIC_ENTRY_FILES = ['rules.ts', 'rules.js'];

type PluginEntry = { file: string; isLogic: boolean };

type ParsedLogic = { logic: PluginLogic & { id?: string }; error: null } | { logic: null; error: string };

type LoadedLogic = { findings: Finding[]; id: string | null; importerIds: string[] | null };

const isDirectory = (target: string) => fs.existsSync(target) && fs.statSync(target).isDirectory();

const resolveLogicEntry = (target: string): PluginEntry | null => {
  const logic = isDirectory(target) ? LOGIC_ENTRY_FILES.map((file) => path.join(target, file)).find((file) => fs.existsSync(file)) : null;
  if (logic) return { file: logic, isLogic: true };
  const entry = resolvePluginEntry(target);
  return entry ? { file: entry, isLogic: false } : null;
};

const isModule = (loaded: unknown): loaded is Record<string, unknown> => !!loaded && typeof loaded === 'object';

const parseLoaded = (loaded: unknown, isLogic: boolean): ParsedLogic => {
  if (!isModule(loaded)) return { logic: null, error: 'moduł nie eksportuje niczego' };
  if (isLogic) return parsePluginLogic({ rules: loaded.rules, importers: loaded.importers });
  const { plugin, error } = parseBlueprintPlugin(loaded.plugin);
  return plugin ? { logic: plugin, error: null } : { logic: null, error };
};

const loadFailure = (pluginPath: string, code: string, message: string): LoadedLogic => ({ findings: [{ level: 'error', code, file: pluginPath, message }], id: null, importerIds: null });

const loadPluginLogic = async (bundle: Bundle, entry: PluginEntry, pluginPath: string, runtime: CliRuntime): Promise<LoadedLogic> => {
  let loaded: unknown;
  try {
    loaded = await runtime.loadModule(entry.file);
  } catch (error) {
    return loadFailure(pluginPath, 'plugin-load', `Nie udało się wczytać pluginu: ${error instanceof Error ? error.message : String(error)}`);
  }
  const { logic, error } = parseLoaded(loaded, entry.isLogic);
  if (!logic) return loadFailure(pluginPath, 'plugin-invalid', error);
  const findings = (logic.rules ?? []).flatMap((rule) => runPluginRule(bundle, pluginPath, rule));
  return { findings, id: logic.id ?? null, importerIds: (logic.importers ?? []).map((importer) => importer.id) };
};

export const pluginFindings = async (bundle: Bundle, dir: string, runtime: CliRuntime | null): Promise<Finding[]> => {
  const findings: Finding[] = [];
  const known: KnownPlugin[] = [];
  for (const pluginPath of bundle.project.plugins ?? []) {
    const entry = resolveLogicEntry(path.resolve(dir, pluginPath));
    if (!entry) {
      findings.push({ level: 'error', code: 'plugin-not-found', file: pluginPath, message: `Nie znaleziono pluginu „${pluginPath}”.` });
      continue;
    }
    const baseId = path.basename(pluginPath);
    if (!runtime) {
      known.push({ ids: [baseId], importerIds: null });
      continue;
    }
    const loaded = await loadPluginLogic(bundle, entry, pluginPath, runtime);
    findings.push(...loaded.findings);
    known.push({ ids: loaded.id ? [loaded.id, baseId] : [baseId], importerIds: loaded.importerIds });
  }
  return [...findings, ...importerFindings(bundle, known)];
};
