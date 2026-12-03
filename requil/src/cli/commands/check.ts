import { countLabel } from '@core/data';
import type { Finding } from '@core/model';
import { staleAgentDocs, writeIndexedDocs, type IndexedProject } from '@server/project-fs';
import { checkProjectDir } from '@server/project-check';
import type { CliRuntime } from '../cli-runtime.types';
import type { ParsedArgs } from '../parse-args';
import { countFindings, printFindings } from '../print-findings';

const staleFindings = (indexed: IndexedProject): Finding[] => {
  const stale = staleAgentDocs(indexed);
  if (!stale.length) return [];
  return [{ level: 'error', code: 'index-stale', file: stale[0], message: `the index is stale (${countLabel(stale.length, 'file')}); run check without --no-write or requil index.` }];
};

export const runCheck = async (parsed: ParsedArgs, runtime: CliRuntime | null) => {
  const [dir] = parsed.positional;
  if (!dir) throw new Error('Usage: check <project dir> [--no-write]');
  const { bundle, indexed, findings: checked, repoInfo } = await checkProjectDir(dir, runtime);
  const shouldWrite = !parsed.flags['no-write'];
  const findings = [...checked, ...(shouldWrite ? [] : staleFindings(indexed))];
  const counts = Object.entries(bundle.entities).map(([kind, list]) => `${kind}: ${list.length}`);
  console.log(`Project ${bundle.project.id}: ${counts.join(', ')}`);
  if (repoInfo) console.log(repoInfo);
  printFindings(findings);
  if (shouldWrite) {
    const paths = writeIndexedDocs(indexed);
    console.log(`Index sha256:${indexed.fingerprint}: wrote ${countLabel(paths.files.length, 'file')}.`);
  }
  return countFindings(findings).errors ? 1 : 0;
};
