import { loadConcepts } from '@core/concepts/load-concepts';
import type { Bundle, Finding, ProjectFiles } from '@core/model';
import { DETAILS_FILE, SWITCHES_FILE } from './bundle-paths';
import { loadEntities } from './load-entities';
import { loadExports } from './load-exports';
import { loadKinds } from './load-kinds';
import { loadProjectConfig } from './load-project-config';
import { loadViews } from './load-views';
import { readYaml } from './read-yaml';

const readOptionalYaml = (files: ProjectFiles, file: string, findings: Finding[]) => {
  const text = files[file];
  if (text == null) return null;
  const read = readYaml(text, file);
  findings.push(...read.findings);
  return read.value;
};

export const buildBundle = (files: ProjectFiles, root: string): Bundle => {
  const findings: Finding[] = [];
  const config = loadProjectConfig(files, root);
  const kinds = loadKinds(files);
  const entities = loadEntities(files, kinds.kinds);
  const views = loadViews(files, config.project.views ?? []);
  const exports = loadExports(files);
  const concepts = loadConcepts(files);
  findings.push(...config.findings, ...kinds.findings, ...entities.findings, ...views.findings, ...exports.findings, ...concepts.findings);
  const switchesConfig = readOptionalYaml(files, SWITCHES_FILE, findings);
  const detailsConfig = readOptionalYaml(files, DETAILS_FILE, findings);
  return {
    root,
    project: config.project,
    conditions: config.conditions,
    kinds: kinds.kinds,
    entities: entities.entities,
    views: views.views,
    switchesConfig,
    detailsConfig,
    exports: exports.exports,
    concepts: concepts.concepts,
    linked: {},
    findings,
  };
};

