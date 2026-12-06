import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { stringifyExport } from '@core/assemble';
import { countLabel } from '@core/data';
import { parseEntityFile, serializeEntityFile } from '@core/format';
import { loadProject } from '@server/project-fs';
import { firstDifference } from './first-difference';
import { checkPatchSample } from './patch-sample';
import { localProjectDir, REFERENCE_HTML } from '../support/paths.mjs';

const PROJECT_DIR = localProjectDir('reference-project');
const SCHEMA_SCRIPT = /<script type="application\/json" id="schema">([\s\S]*?)<\/script>/;
const EXPORT_NAME = 'schema';

const checkExport = () => {
  const match = SCHEMA_SCRIPT.exec(readFileSync(REFERENCE_HTML, 'utf8'));
  if (!match?.[1]) return ['no schema script in the reference'];
  const actual = `\n${stringifyExport(loadProject(PROJECT_DIR), EXPORT_NAME)}\n`;
  const difference = firstDifference(match[1], actual);
  console.log(difference ? `export: DIFFERENCE\n${difference}` : `export: byte-identical (${countLabel(actual.length, 'char')})`);
  return difference ? ['the export differs from the reference'] : [];
};

const checkPlanKeys = () => {
  const bundle = loadProject(PROJECT_DIR);
  const before = stringifyExport(bundle, EXPORT_NAME);
  for (const list of Object.values(bundle.entities)) for (const entity of list) Object.assign(entity.data, { temporary: true, plannedBy: 'concept/stage' });
  const after = stringifyExport(bundle, EXPORT_NAME);
  console.log(after === before ? 'export: temporary and plannedBy stay out' : 'export: plan keys LEAK into the export');
  return after === before ? [] : ['temporary or plannedBy reached the export'];
};

const checkFiles = () => {
  const bundle = loadProject(PROJECT_DIR);
  const problems: string[] = [];
  let count = 0;
  for (const [kindId, list] of Object.entries(bundle.entities)) {
    const kind = bundle.kinds[kindId];
    if (!kind) continue;
    for (const entity of list) {
      count += 1;
      const text = readFileSync(resolve(PROJECT_DIR, entity.file), 'utf8');
      const parsed = parseEntityFile(text, kind);
      const again = serializeEntityFile(parsed.data, kind, parsed.notes);
      if (again !== text) problems.push(`${entity.file}: ${firstDifference(text, again) ?? ''}`);
    }
  }
  console.log(`parse -> serialize: ${count - problems.length}/${count} files identical`);
  return problems;
};

const checkPatch = () => {
  const { problems, patched } = checkPatchSample();
  console.log(problems.length ? `patch: ERRORS\n${patched}` : 'patch: comments, key order and notes preserved');
  return problems;
};

export const main = async (): Promise<number> => {
  const problems = [...checkExport(), ...checkPlanKeys(), ...checkFiles(), ...checkPatch()];
  for (const problem of problems) console.log(`- ${problem}`);
  console.log(problems.length ? `RESULT: ${countLabel(problems.length, 'problem')}` : 'RESULT: OK');
  return problems.length ? 1 : 0;
};
