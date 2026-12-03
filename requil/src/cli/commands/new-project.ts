import fs from 'node:fs';
import path from 'node:path';

import { writeAgentDocs } from '@server/project-fs';
import { createProjectAt, EMPTY_TEMPLATE_ID, resolveRegistryPath, resolveToolRoot, type ScaffoldSource } from '@server/registry';

import { flagString, type ParsedArgs } from '../parse-args';

const USAGE = 'Użycie: new <katalog docelowy> --id <id> --name <nazwa> [--template <id szablonu> | --copy <katalog projektu>] [--registry <plik>]';

const readSource = (parsed: ParsedArgs): ScaffoldSource => {
  const template = flagString(parsed, 'template');
  const copy = flagString(parsed, 'copy');
  if (template && copy) throw new Error(`--template i --copy wykluczają się. ${USAGE}`);
  if (copy) return { copyDir: path.resolve(copy) };
  return { template: template ?? EMPTY_TEMPLATE_ID };
};

const readRegistry = (parsed: ParsedArgs, toolRoot: string) => {
  const given = flagString(parsed, 'registry');
  if (given) return path.resolve(given);
  const fallback = resolveRegistryPath(toolRoot);
  return fs.existsSync(fallback) ? fallback : null;
};

export const runNewProject = (parsed: ParsedArgs) => {
  const [targetDir] = parsed.positional;
  const id = flagString(parsed, 'id');
  const name = flagString(parsed, 'name');
  if (!targetDir || !id || !name) throw new Error(USAGE);
  const toolRoot = resolveToolRoot();
  const registryPath = readRegistry(parsed, toolRoot);
  const result = createProjectAt({ targetDir, id, name, source: readSource(parsed), registryPath, toolRoot });
  if (result.error != null) {
    console.error(`BŁĄD ${result.error}`);
    return 1;
  }
  const written = writeAgentDocs(result.project.dir);
  console.log(`Projekt ${result.project.id} założony w ${result.project.dir}; indeks: ${written.files.length} plików.`);
  console.log(registryPath ? `Rejestr ${registryPath}: dopisano ${result.project.path}.` : 'Bez rejestru (podaj --registry, żeby dopisać).');
  return 0;
};
