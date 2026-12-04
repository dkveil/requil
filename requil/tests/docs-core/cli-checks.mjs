import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { TOOL_ROOT } from '../support/paths.mjs';

const requil = (...args) => {
  const result = spawnSync(process.execPath, [join(TOOL_ROOT, 'bin/requil.mjs'), ...args], { cwd: TOOL_ROOT, encoding: 'utf8' });
  return { code: result.status, out: `${result.stdout}${result.stderr}` };
};

const check = (label, ok, detail = '') => ({ label, ok, detail });

export const cliChecks = (dir) => {
  const checked = requil('check', dir);
  const featureRefs = requil('refs', dir, '@feature/reminders', '--in');
  const conceptRefs = requil('refs', dir, '@concept/lending', '--in');
  const showConcept = requil('show', dir, '@concept/lending');
  const showFeature = requil('show', dir, '@feature/reminders');
  const featureImpact = requil('impact', dir, '@feature/reminders');
  const conceptImpact = requil('impact', dir, '@concept/lending');
  const stages = requil('list', dir, '@stage');
  const found = requil('find', dir, 'loans', '--kind', '@feature');
  const path = requil('path', dir, '@stage/lending/fines');
  const brief = requil('concept', dir, 'lending');
  const verify = requil('index', dir, '--verify');
  const indexDoc = readFileSync(join(dir, 'INDEX.md'), 'utf8');
  const entities = readFileSync(join(dir, 'index/entities.tsv'), 'utf8');
  return [
    check('cli check: the fixture has no findings', checked.code === 0 && checked.out.includes('Errors: 0, warnings: 0.'), checked.out),
    check('cli refs --in @feature/reminders: decision ref, concept ref, note link', ['decision/reminder-channel\tfeatures\tref', '@concept/lending\tfeatures\tref', 'note/loan-rules\tcontent\tlink'].every((line) => featureRefs.out.includes(line)), featureRefs.out),
    check('cli refs --in @concept/lending: decision ref and note link', conceptRefs.code === 0 && conceptRefs.out.includes('decision/reminder-channel\tconcept\tref') && conceptRefs.out.includes('note/loan-rules\tcontent\tlink'), conceptRefs.out),
    check('cli show @concept/lending prints the concept from its file', showConcept.code === 0 && showConcept.out.includes('concepts/lending.yaml') && showConcept.out.includes('name: Lending'), showConcept.out),
    check('cli show @feature/reminders prints the switch entity', showFeature.code === 0 && showFeature.out.includes('name: Reminders'), showFeature.out),
    check('cli impact @feature/reminders', featureImpact.code === 0 && featureImpact.out.startsWith('feature/reminders: Reminders'), featureImpact.out),
    check('cli impact @concept/lending covers its features', conceptImpact.code === 0 && conceptImpact.out.includes('@concept/lending: Lending (3 features)') && conceptImpact.out.includes('feature/fines: Fines'), conceptImpact.out),
    check('cli list @stage and find --kind @feature', stages.out.trim().split('\n').length === 2 && found.out.includes('feature/loans'), `${stages.out} | ${found.out}`),
    check('cli path of a stage goes through its concept', path.code === 0 && path.out.includes('0\t@concept/lending'), path.out),
    check('cli concept brief has Related documents', brief.code === 0 && brief.out.includes('## Related documents (2)'), brief.out.slice(-400)),
    check('agent index lists concepts and stages compactly', indexDoc.includes('`@concept/<id>` (1)') && indexDoc.includes('`@stage/<concept>/<stage>` (2)') && entities.includes('@stage/lending/fines\t'), indexDoc),
    check('cli index --verify after check', verify.code === 0, verify.out),
  ];
};
