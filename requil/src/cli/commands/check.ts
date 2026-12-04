import { countLabel } from '@core/data';
import type { Finding } from '@core/model';
import { staleAgentDocs, writeIndexedDocs, type IndexedProject } from '@server/project-fs';
import { checkProjectDir } from '@server/project-check';
import type { CliRuntime } from '../cli-runtime.types';
import type { ParsedArgs } from '../parse-args';
import { countFindings, printFindings } from '../print-findings';
import { printJson } from '../query-output';

const staleFindings = (indexed: IndexedProject): Finding[] => {
  const stale = staleAgentDocs(indexed);
  if (!stale.length) return [];
  return [{ level: 'error', code: 'index-stale', file: stale[0], message: `the index is stale (${countLabel(stale.length, 'file')}); run check without --no-write or requil index.` }];
};

export const runCheck = async (parsed: ParsedArgs, runtime: CliRuntime | null) => {
  const [dir] = parsed.positional;
  if (!dir) throw new Error('Usage: check <project dir> [--no-write] [--json]');
  const { bundle, indexed, findings: checked, repoInfo } = await checkProjectDir(dir, runtime);
  const shouldWrite = !parsed.flags['no-write'];
  const findings = [...checked, ...(shouldWrite ? [] : staleFindings(indexed))];
  const totals = countFindings(findings);
  const written = shouldWrite ? writeIndexedDocs(indexed).files.length : null;
  if (parsed.flags.json) {
    const entities = Object.fromEntries(Object.entries(bundle.entities).map(([kind, list]) => [kind, list.length]));
    printJson({ project: bundle.project.id, entities, ...totals, findings, index: written == null ? null : { fingerprint: indexed.fingerprint, files: written } });
    return totals.errors ? 1 : 0;
  }
  const counts = Object.entries(bundle.entities).map(([kind, list]) => `${kind}: ${list.length}`);
  console.log(`Project ${bundle.project.id}: ${counts.join(', ')}`);
  if (repoInfo) console.log(repoInfo);
  printFindings(findings);
  if (written != null) console.log(`Index sha256:${indexed.fingerprint}: wrote ${countLabel(written, 'file')}.`);
  return totals.errors ? 1 : 0;
};
