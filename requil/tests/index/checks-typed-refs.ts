import { runCli } from './run-cli';

const COLUMN_EDGE = 'migration-table/legacy-accountants\tcolumns.email.target\titem\t#fields.email';
const PLAN_EDGE = 'migration/plan\tunfilled.target\titem\t#fields.phone';
const TRANSITION_EDGE = 'ref\tref\tstep/login-form';

export const checkTypedRefs = async (dir: string): Promise<string[]> => {
  const accountIn = await runCli(['refs', dir, 'table/account', '--in', '--limit', '200']);
  const transition = await runCli(['refs', dir, 'step/ref-3', '--out']);
  const aliasTransition = await runCli(['refs', dir, 'step/ref-5', '--out']);
  const target = await runCli(['card', dir, 'step/login-form']);
  const problems: string[] = [];
  if (!accountIn.out.includes(COLUMN_EDGE)) problems.push('refs --in table/account does not show the migration column legacy-accountants.email');
  if (!accountIn.out.includes(PLAN_EDGE)) problems.push('refs --in table/account does not show the target from migration.unfilled');
  if (!transition.out.includes(TRANSITION_EDGE)) problems.push('refs --out step/ref-3 does not show the target step step/login-form');
  if (aliasTransition.out.includes('\tref\tstep/')) problems.push('a transition to an anchor from also (landing) gave an edge');
  if (!/ref step \(\d+\): [^\n]*step\/ref-3/.test(target.out)) problems.push('card step/login-form does not show the transition step/ref-3 among the referrers');
  console.log(`typed references: refs --in table/account ${accountIn.out.split('\n').length - 3} lines, transition step/ref-3 -> step/login-form: ${transition.out.includes(TRANSITION_EDGE)}`);
  return problems;
};
