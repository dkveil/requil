import { disassemble, exportKinds, readExportDef } from '@core/assemble';
import { loadProject, replaceEntities } from '@server/project-fs';
import type { ParsedArgs } from '../parse-args';
import { countFindings, printFindings } from '../print-findings';
import { readJsonSource } from '../read-json-source';

export const runImportJson = (parsed: ParsedArgs) => {
  const [dir, name, source] = parsed.positional;
  if (!dir || !name || !source) throw new Error('Użycie: import-json <katalog projektu> <nazwa eksportu> <plik.json | plik.html#idSkryptu>');
  const bundle = loadProject(dir);
  const def = readExportDef(bundle, name);
  const result = disassemble(readJsonSource(source), def, bundle.kinds);
  printFindings(result.findings);
  if (countFindings(result.findings).errors) return 1;
  const { written, findings } = replaceEntities({ dir, kinds: bundle.kinds, kindIds: exportKinds(def, bundle.kinds), entities: result.entities, orders: result.orders });
  printFindings(findings);
  if (findings.length) return 1;
  console.log(`Zapisano byty: ${Object.entries(written).map(([kind, count]) => `${kind}: ${count}`).join(', ')}.`);
  return 0;
};
