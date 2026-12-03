import path from 'node:path';
import type { PackEntry } from '@core/model';
import { describePackContents, formatPackPlan } from '@core/packs';
import { listPacks, loadPack, readPackReadme, runPackInstall, toPackEntry } from '@server/packs';
import { resolvePacksRoot, resolveToolRoot } from '@server/registry';
import type { CliRuntime } from '../cli-runtime.types';
import type { ParsedArgs } from '../parse-args';
import { countFindings, printFindings } from '../print-findings';

const USAGE = 'Usage: pack list | pack show <pack id> | pack add <project dir> <pack id> [--samples] [--skip-existing] [--dry-run]';
const README_LINES = 12;

const packLine = (pack: PackEntry) => [pack.id, pack.version, pack.name, describePackContents(pack.contents)].join('\t');

const packsRoot = () => resolvePacksRoot(resolveToolRoot());

const runList = () => {
  const packs = listPacks(packsRoot());
  if (!packs.length) console.log('No packs.');
  for (const pack of packs) console.log(packLine(pack));
  return 0;
};

const runShow = (packId: string | undefined) => {
  if (!packId) throw new Error(USAGE);
  const pack = loadPack(packsRoot(), packId);
  if (!pack) {
    console.error(`ERROR there is no pack "${packId}"`);
    return 1;
  }
  const entry = toPackEntry(pack.manifest);
  const readme = readPackReadme(pack.dir);
  console.log(`${entry.id} ${entry.version}: ${entry.name}`);
  console.log(entry.description);
  console.log(`contents: ${describePackContents(entry.contents) || 'nothing'}`);
  console.log(`requires kinds: ${entry.requires.kinds.join(', ') || 'none'}`);
  console.log(`tags: ${entry.tags.join(', ')}; license: ${pack.manifest.license}; requil: ${pack.manifest.requil}`);
  if (readme) console.log(['', ...readme.trimEnd().split(/\r?\n/).slice(0, README_LINES), ''].join('\n'));
  console.log(`files (${Object.keys(pack.source.files).length}):`);
  for (const file of Object.keys(pack.source.files)) console.log(`  ${file}`);
  return 0;
};

const runAdd = async (parsed: ParsedArgs, runtime: CliRuntime | null) => {
  const [, dir, packId] = parsed.positional;
  if (!dir || !packId) throw new Error(USAGE);
  const input = { pack: packId, samples: Boolean(parsed.flags.samples), skipExisting: Boolean(parsed.flags['skip-existing']), dryRun: Boolean(parsed.flags['dry-run']) };
  const result = await runPackInstall({ packsRoot: packsRoot(), projectDir: path.resolve(dir), input, runtime });
  if (result.error != null) {
    if (result.plan) for (const line of formatPackPlan(result.plan)) console.log(line);
    else console.error(`ERROR ${result.error}`);
    return 1;
  }
  const { plan, result: installed } = result.response;
  for (const line of formatPackPlan(plan)) console.log(line);
  if (!installed) return plan.ready ? 0 : 1;
  console.log(`Installed ${plan.pack.id} ${plan.pack.version}: wrote ${installed.files.length} files.`);
  printFindings(installed.findings);
  return countFindings(installed.findings).errors ? 1 : 0;
};

export const runPack = async (parsed: ParsedArgs, runtime: CliRuntime | null) => {
  const [action] = parsed.positional;
  if (action === 'list') return runList();
  if (action === 'show') return runShow(parsed.positional[1]);
  if (action === 'add') return runAdd(parsed, runtime);
  throw new Error(USAGE);
};
