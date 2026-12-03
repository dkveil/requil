import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Bundle, Finding, LinkedProject } from '@core/model';
import { buildBundle, PROJECT_FILE } from '@core/bundle';
import { readProjectFiles } from './read-project-files';

const loadLinked = (root: string, alias: string, path: string): LinkedProject | Finding => {
  const linkedRoot = resolve(root, path);
  if (!existsSync(linkedRoot)) {
    return { level: 'error', code: 'uses-missing', message: `Project “${alias}” (${path}) does not exist.`, file: PROJECT_FILE };
  }
  const linked = buildBundle(readProjectFiles(linkedRoot), linkedRoot);
  return { alias, root: linkedRoot, project: linked.project, kinds: linked.kinds, entities: linked.entities };
};

export const loadProject = (dir: string): Bundle => {
  const root = resolve(dir);
  const bundle = buildBundle(readProjectFiles(root), root);
  for (const use of bundle.project.uses ?? []) {
    const result = loadLinked(root, use.as, use.path);
    if ('alias' in result) bundle.linked[use.as] = result;
    else bundle.findings.push(result);
  }
  return bundle;
};
