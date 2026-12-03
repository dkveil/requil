import { runCard } from './commands/card';
import { runCheck } from './commands/check';
import { runConcept } from './commands/concept';
import { runExport } from './commands/export';
import { runFind } from './commands/find';
import { runImpact } from './commands/impact';
import { runImportJson } from './commands/import-json';
import { runIndex } from './commands/index-command';
import { runList } from './commands/list';
import { runNewProject } from './commands/new-project';
import { runPath } from './commands/path';
import { runRefs } from './commands/refs';
import { runShow } from './commands/show';
import { runSubtree } from './commands/subtree';
import type { CliRuntime } from './cli-runtime.types';
import { unknownFlagError } from './command-flags';
import { parseArgs, type ParsedArgs } from './parse-args';

const COMMANDS: Record<string, (parsed: ParsedArgs, runtime: CliRuntime | null) => number | Promise<number>> = {
  check: runCheck,
  export: runExport,
  'import-json': runImportJson,
  index: runIndex,
  find: runFind,
  list: runList,
  show: runShow,
  card: runCard,
  refs: runRefs,
  path: runPath,
  subtree: runSubtree,
  impact: runImpact,
  concept: runConcept,
  new: runNewProject,
};

const USAGE = [
  'Użycie: blueprint <komenda> <katalog projektu> ...',
  '  check <katalog> [--no-write]              walidacja, lint, odświeżenie indeksu (INDEX.md, FORMAT.md, index/)',
  '  export <katalog> <nazwa> [--out plik]     składa dokument JSON według exports/<nazwa>.yaml',
  '  import-json <katalog> <nazwa> <plik.json | plik.html#id>  rozkłada dokument na pliki bytów',
  '  index <katalog> [--verify]                zapis indeksu; --verify: kod 1, gdy nieaktualny',
  '  find <katalog> <tekst> [--kind rodzaj]    byty po id, aliasie, opisie albo treści pól (miejsce z kluczem elementu)',
  '  list <katalog> <rodzaj>                   byty rodzaju w kolejności kolekcji: adres i opis',
  '  show <katalog> <adres> [--brief] [--sections a,b]  plik bytu; adres z # pokazuje element listy',
  '  card <katalog> <adres>                    karta: opis, warunek, osadzenia, hierarchia, odwołania w obie strony',
  '  refs <katalog> <adres> [--in] [--out] [--rel relacja] [--kind rodzaj]  krawędzie bytu z warunkiem; adres z # = tylko ten element',
  '  path <katalog> <adres>                    przodkowie od korzenia',
  '  subtree <katalog> <adres> [--depth N]     potomkowie (domyślnie 3 poziomy)',
  '  impact <katalog> <id przełącznika>        wpływ przełącznika z kosztem',
  '  concept <project dir> [concept id] [--features a,b,c | --selected]',
  '                                            without an id: concepts as id, status, feature count, name; with an id: a Markdown brief of its features',
  '                                            for a coding agent (--features: only these; --selected: only the ones ticked in the app, from ui/state.json)',
  '  new <katalog docelowy> --id <id> --name <nazwa> [--template <id> | --copy <katalog projektu>] [--registry <plik>]',
  '                                            nowy projekt (domyślnie szablon empty); dopisuje do rejestru podanego albo domyślnego, gdy istnieje',
  'Adres: rodzaj/id, rodzaj/id#lista.klucz. Wspólne flagi zapytań: --limit N (40; 0 = tylko liczba), --offset N, --budget ZNAKI (6000), --json (zwarty JSON). Nieznana flaga: kod 1.',
].join('\n');

export const main = async (args: string[], runtime: CliRuntime | null = null): Promise<number> => {
  const [command, ...rest] = args;
  const run = command ? COMMANDS[command] : null;
  if (!run) {
    console.log(USAGE);
    return command ? 1 : 0;
  }
  const parsed = parseArgs(rest);
  const flagError = unknownFlagError(command ?? '', parsed);
  if (flagError) {
    console.error(flagError);
    return 1;
  }
  try {
    return await run(parsed, runtime);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
};
