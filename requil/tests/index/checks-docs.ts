import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { runGit } from '@server/git';

import { runCli } from './run-cli';

type Probe = { name: string; ok: boolean };

const rowsOf = (out: string, prefix: string) => out.split('\n').filter((line) => line.startsWith(prefix));

const addressesOf = (out: string) => out.split('\n').filter((line) => /^[a-z@][^\t\s]*\//.test(line)).map((line) => line.split('\t')[0] ?? '');

const listProbes = async (dir: string): Promise<Probe[]> => {
  const open = await runCli(['list', dir, 'decision', '--where', 'status=open']);
  const several = await runCli(['list', dir, 'decision,milestone', '--where', 'decisions=decision/remember-me']);
  const negated = await runCli(['list', dir, 'decision', '--where', 'status!=dropped', '--limit', '0']);
  const empty = await runCli(['list', dir, 'decision', '--where', 'supersedes=', '--limit', '0']);
  const combined = await runCli(['list', dir, 'milestone', '--where', 'status=planned,active', '--where', 'decisions=reset-by-email']);
  const columns = await runCli(['list', dir, 'milestone', '--fields', 'status,due']);
  const json = await runCli(['list', dir, 'decision', '--where', 'status=open', '--fields', 'owner', '--json']);
  const unknownField = await runCli(['list', dir, 'decision', '--where', 'colour=red']);
  const badWhere = await runCli(['list', dir, 'decision', '--where', 'status']);
  const plain = await runCli(['list', dir, 'decision']);
  const parsed = JSON.parse(json.out) as { total: number; items: { address: string; fields: Record<string, string[]> }[] };
  return [
    { name: 'list --where status=open', ok: open.code === 0 && addressesOf(open.out).join() === 'decision/remember-me' },
    { name: 'list of two kinds --where on a list of refs, by address', ok: addressesOf(several.out).join() === 'milestone/sign-in-release' },
    { name: 'list --where field!=value', ok: negated.out.includes('total: 3') },
    { name: 'list --where field= (empty)', ok: empty.out.includes('total: 3') },
    { name: 'list with two --where (and) and alternatives (or), by bare id', ok: addressesOf(combined.out).join() === 'milestone/recovery-release' },
    { name: 'list --fields adds columns', ok: rowsOf(columns.out, 'milestone/sign-in-release\tactive\t2026-03-06\t').length === 1 },
    { name: 'list --json with --fields', ok: parsed.total === 1 && parsed.items[0]?.fields.owner?.[0] === 'Product team' },
    { name: 'list --where with an unknown field: exit code 1', ok: unknownField.code === 1 && unknownField.out.includes('colour') },
    { name: 'list --where without an operator: exit code 1', ok: badWhere.code === 1 },
    { name: 'list without new flags keeps address and summary', ok: rowsOf(plain.out, 'decision/').every((line) => line.split('\t').length === 2) && rowsOf(plain.out, 'decision/').length === 4 },
  ];
};

const indexProbes = async (dir: string): Promise<Probe[]> => {
  const checked = await runCli(['check', dir, '--json']);
  const report = JSON.parse(checked.out) as { errors: number; warnings: number; entities: Record<string, number>; index: { files: number } | null };
  const docs = existsSync(join(dir, 'index/docs.tsv')) ? readFileSync(join(dir, 'index/docs.tsv'), 'utf8') : '';
  const indexDoc = readFileSync(join(dir, 'INDEX.md'), 'utf8');
  return [
    { name: 'check --json', ok: checked.code === 0 && report.errors === 0 && report.entities.decision === 4 && report.index != null },
    { name: 'index/docs.tsv lists every document with its status and targets', ok: rowsOf(docs, '').filter(Boolean).length === 9 && docs.includes('decision/remember-me\topen\tscreen/login table/sessions\n') },
    { name: 'INDEX.md has the Documents section and the start commands', ok: indexDoc.includes('## Documents') && indexDoc.includes('- `decision` (4): open 1, decided 2, dropped 1') && indexDoc.includes('- Start with `requil find . <word>`') },
  ];
};

const editProbes = async (dir: string): Promise<Probe[]> => {
  const file = join(dir, 'entities/decision/remember-me.md');
  const note = join(dir, 'entities/note/kickoff.md');
  const before = readFileSync(file, 'utf8');
  const refused = await runCli(['entity', 'set', dir, 'decision/remember-me', '--set', 'status=maybe']);
  const unchanged = readFileSync(file, 'utf8') === before;
  const changed = await runCli(['entity', 'set', dir, 'decision/remember-me', '--set', 'status=decided', '--set', 'outcome=Keep the session for 30 days.', '--unset', 'owner']);
  const after = readFileSync(file, 'utf8');
  const noteBefore = readFileSync(note, 'utf8');
  await runCli(['entity', 'set', dir, 'note/kickoff', '--set', 'title=Kickoff']);
  const noteAfter = readFileSync(note, 'utf8');
  const missing = await runCli(['entity', 'set', dir, 'decision/nothing', '--set', 'status=open']);
  const listed = await runCli(['list', dir, 'decision', '--where', 'status=decided', '--limit', '0']);
  return [
    { name: 'entity set with an invalid value: exit code 1, file unchanged', ok: refused.code === 1 && refused.out.includes('enum-value') && unchanged },
    { name: 'entity set and --unset change only those keys and the section', ok: changed.code === 0 && after.includes('status: decided') && !after.includes('owner:') && after.includes('## Outcome\n\nKeep the session for 30 days.') && after.includes('## Context') },
    { name: 'entity set keeps the flow style and the body of other keys', ok: noteAfter === noteBefore.replace('title: Kickoff meeting', 'title: Kickoff') },
    { name: 'entity set on a missing entity: exit code 1', ok: missing.code === 1 },
    { name: 'entity set refreshes what queries see', ok: listed.out.includes('total: 3') },
  ];
};

const changesProbes = async (dir: string): Promise<Probe[]> => {
  const byFiles = await runCli(['changes', dir, '--kind', 'note']);
  const future = await runCli(['changes', dir, '--since', '2999-01-01', '--limit', '0']);
  const revisionWithoutGit = await runCli(['changes', dir, '--since', 'HEAD~1']);
  const git = async (...args: string[]) => (await runGit(dir, args)).code;
  const setup = [
    await git('init', '-q'),
    await git('add', '-A'),
    await git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-q', '-m', 'docs'),
  ];
  appendFileSync(join(dir, 'entities/note/kickoff.md'), '\nOne more line.\n');
  const withGit = await runCli(['changes', dir, '--kind', 'note,decision']);
  const lines = withGit.out.split('\n');
  return [
    { name: 'changes without git: file times, --kind', ok: byFiles.code === 0 && byFiles.out.includes('file times') && addressesOf(byFiles.out).sort().join() === 'note/kickoff,note/security-review' },
    { name: 'changes --since a later day: none', ok: future.out.includes('total: 0') },
    { name: 'changes --since a revision outside git: exit code 1', ok: revisionWithoutGit.code === 1 },
    { name: 'changes in git: uncommitted first, then commits', ok: setup.every((code) => code === 0) && (lines[2] ?? '').startsWith('note/kickoff\tmodified\t') && (lines[2] ?? '').includes('\tuncommitted\t') && addressesOf(withGit.out).length === 6 },
  ];
};

export const checkDocsQueries = async (dir: string): Promise<string[]> => {
  const probes = [...(await listProbes(dir)), ...(await indexProbes(dir)), ...(await editProbes(dir)), ...(await changesProbes(dir))];
  console.log(`docs queries: ${probes.filter((probe) => probe.ok).length}/${probes.length}`);
  return probes.filter((probe) => !probe.ok).map((probe) => `docs queries: ${probe.name}`);
};
