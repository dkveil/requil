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
  if (!accountIn.out.includes(COLUMN_EDGE)) problems.push('refs --in table/account nie pokazuje kolumny migracji legacy-accountants.email');
  if (!accountIn.out.includes(PLAN_EDGE)) problems.push('refs --in table/account nie pokazuje celu z migration.unfilled');
  if (!transition.out.includes(TRANSITION_EDGE)) problems.push('refs --out step/ref-3 nie pokazuje kroku docelowego step/login-form');
  if (aliasTransition.out.includes('\tref\tstep/')) problems.push('przejście do kotwicy z also (landing) dało krawędź');
  if (!/ref step \(\d+\): [^\n]*step\/ref-3/.test(target.out)) problems.push('card step/login-form nie pokazuje przejścia step/ref-3 we wskazujących');
  console.log(`odwołania typowane: refs --in table/account ${accountIn.out.split('\n').length - 3} linii, przejście step/ref-3 -> step/login-form: ${transition.out.includes(TRANSITION_EDGE)}`);
  return problems;
};
