import { writeFileSync } from 'node:fs';
import { stringifyExport } from '@core/assemble';
import { loadProject } from '@server/project-fs';
import { flagString, type ParsedArgs } from '../parse-args';

export const runExport = (parsed: ParsedArgs) => {
  const [dir, name] = parsed.positional;
  if (!dir || !name) throw new Error('Użycie: export <katalog projektu> <nazwa> [--out plik]');
  const text = `${stringifyExport(loadProject(dir), name)}\n`;
  const out = flagString(parsed, 'out');
  if (!out) {
    process.stdout.write(text);
    return 0;
  }
  writeFileSync(out, text, 'utf8');
  console.log(`Zapisano ${out}.`);
  return 0;
};
