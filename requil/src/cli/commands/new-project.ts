import fs from 'node:fs';
import path from 'node:path';

import { countLabel } from '@core/data';
import { writeAgentDocs } from '@server/project-fs';
import {
  createProjectAt,
  EMPTY_TEMPLATE_ID,
  registryAt,
  registryWriteFile,
  resolveRegistry,
  resolveToolRoot,
  type ScaffoldSource,
} from '@server/registry';

import { flagString, type ParsedArgs } from '../parse-args';

const USAGE = 'Usage: new <target dir> --id <id> --name <name> [--template <template id> | --copy <project dir>] [--registry <file>]';

const readSource = (parsed: ParsedArgs): ScaffoldSource => {
  const template = flagString(parsed, 'template');
  const copy = flagString(parsed, 'copy');
  if (template && copy) throw new Error(`--template and --copy are mutually exclusive. ${USAGE}`);
  if (copy) return { copyDir: path.resolve(copy) };
  return { template: template ?? EMPTY_TEMPLATE_ID };
};

const readRegistry = (parsed: ParsedArgs, toolRoot: string) => {
  const given = flagString(parsed, 'registry');
  if (given) return registryAt(path.resolve(given));
  const fallback = resolveRegistry(toolRoot);
  return fallback.files.some((file) => fs.existsSync(file)) ? fallback : null;
};

export const runNewProject = (parsed: ParsedArgs) => {
  const [targetDir] = parsed.positional;
  const id = flagString(parsed, 'id');
  const name = flagString(parsed, 'name');
  if (!targetDir || !id || !name) throw new Error(USAGE);
  const toolRoot = resolveToolRoot();
  const registry = readRegistry(parsed, toolRoot);
  const result = createProjectAt({ targetDir, id, name, source: readSource(parsed), registry, toolRoot });
  if (result.error != null) {
    console.error(`ERROR ${result.error}`);
    return 1;
  }
  const written = writeAgentDocs(result.project.dir);
  console.log(`Project ${result.project.id} created in ${result.project.dir}; index: ${countLabel(written.files.length, 'file')}.`);
  console.log(registry ? `Registry ${registryWriteFile(registry)}: added ${result.project.path}.` : 'No registry (pass --registry to add the project).');
  return 0;
};
