import { dirname, resolve } from 'node:path';

import { countLabel } from '@core/data';

import { checkListCommand, checkNewCommand } from './checks-agent-commands';
import { checkBudgets } from './checks-budget';
import { checkConsistency } from './checks-consistency';
import { checkDeterminism, checkFreshnessAndLinks, checkLinkedProject } from './checks-copy';
import { copyProjects } from './project-copy';
import { checkReviewFindings, checkReviewHierarchy, checkReviewQueries } from './checks-review';
import { checkTypedRefs } from './checks-typed-refs';

const PROJECTS_ROOT = resolve(import.meta.dirname, '../../../projects');
const PANEL = 'reference-project';
const MODEL = 'product-model';

export const main = async () => {
  const copies = copyProjects(PROJECTS_ROOT, [PANEL, MODEL]);
  const scratch = copyProjects(PROJECTS_ROOT, [PANEL]);
  try {
    const panel = copies.dirOf(PANEL);
    const problems = [
      ...(await checkDeterminism(panel)),
      ...(await checkBudgets(panel)),
      ...(await checkTypedRefs(panel)),
      ...(await checkReviewQueries(panel)),
      ...(await checkReviewHierarchy(copies.dirOf(MODEL))),
      ...(await checkReviewFindings(scratch.dirOf(PANEL))),
      ...checkConsistency(resolve(PROJECTS_ROOT, PANEL)),
      ...(await checkLinkedProject(copies.dirOf(MODEL))),
      ...(await checkListCommand(panel)),
      ...(await checkNewCommand(dirname(panel), copies.dirOf(MODEL))),
      ...(await checkFreshnessAndLinks(panel)),
    ];
    for (const problem of problems) console.log(`FAIL ${problem}`);
    console.log(problems.length ? `RESULT: ${countLabel(problems.length, 'problem')}` : 'RESULT: OK');
    return problems.length ? 1 : 0;
  } finally {
    copies.remove();
    scratch.remove();
  }
};
