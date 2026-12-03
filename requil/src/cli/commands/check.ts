import { countLabel } from '@core/data';
import { findingsOfIndex } from '@core/index';
import type { Finding } from '@core/model';
import { checkProject } from '@core/views';
import { indexProject, loadProject, staleAgentDocs, writeIndexedDocs, type IndexedProject } from '@server/project-fs';
import type { CliRuntime } from '../cli-runtime.types';
import type { ParsedArgs } from '../parse-args';
import { countFindings, printFindings } from '../print-findings';
import { registerFeatureViewChecks } from './config-findings';
import { pluginFindings } from './plugin-findings';
import { repoFindings } from './repo-findings';

const staleFindings = (indexed: IndexedProject): Finding[] => {
  const stale = staleAgentDocs(indexed);
  if (!stale.length) return [];
  return [{ level: 'error', code: 'index-stale', file: stale[0], message: `the index is stale (${countLabel(stale.length, 'file')}); run check without --no-write or requil index.` }];
};

export const runCheck = async (parsed: ParsedArgs, runtime: CliRuntime | null) => {
  const [dir] = parsed.positional;
  if (!dir) throw new Error('Usage: check <project dir> [--no-write]');
  registerFeatureViewChecks();
  const bundle = loadProject(dir);
  const indexed = indexProject(bundle);
  const shouldWrite = !parsed.flags['no-write'];
  const repos = repoFindings(bundle);
  const findings = [
    ...checkProject(bundle),
    ...findingsOfIndex(indexed.index),
    ...(await pluginFindings(bundle, dir, runtime)),
    ...repos.findings,
    ...(shouldWrite ? [] : staleFindings(indexed)),
  ];
  const counts = Object.entries(bundle.entities).map(([kind, list]) => `${kind}: ${list.length}`);
  console.log(`Project ${bundle.project.id}: ${counts.join(', ')}`);
  if (repos.info) console.log(repos.info);
  printFindings(findings);
  if (shouldWrite) {
    const paths = writeIndexedDocs(indexed);
    console.log(`Index sha256:${indexed.fingerprint}: wrote ${countLabel(paths.files.length, 'file')}.`);
  }
  return countFindings(findings).errors ? 1 : 0;
};
