import { runCard } from './commands/card';
import { runChanges } from './commands/changes';
import { runCheck } from './commands/check';
import { runConcept } from './commands/concept';
import { runEntity } from './commands/entity';
import { runExport } from './commands/export';
import { runFind } from './commands/find';
import { runHook } from './commands/hook';
import { runImpact } from './commands/impact';
import { runImportJson } from './commands/import-json';
import { runIndex } from './commands/index-command';
import { runList } from './commands/list';
import { runMapBrief } from './commands/map-brief';
import { runNewProject } from './commands/new-project';
import { runPack } from './commands/pack';
import { runPath } from './commands/path';
import { runRefs } from './commands/refs';
import { runShow } from './commands/show';
import { runSkills } from './commands/skills';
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
  changes: runChanges,
  concept: runConcept,
  new: runNewProject,
  'map-brief': runMapBrief,
  pack: runPack,
  entity: runEntity,
  hook: runHook,
  skills: runSkills,
};

const USAGE = [
  'Usage: requil <command> <project dir> ...',
  '  check <dir> [--no-write] [--json]         validation, lint, index refresh (INDEX.md, FORMAT.md, index/); --json: counts and findings as JSON',
  '  export <dir> <name> [--out file]          assembles a JSON document according to exports/<name>.yaml',
  '  import-json <dir> <name> <file.json | file.html#id>  splits a document into entity files',
  '  index <dir> [--verify]                    writes the index; --verify: exit code 1 when stale',
  '  find <dir> <text> [--kind kind]           entities by id, alias, summary or field content (place with the item key)',
  '  list <dir> <kind[,kind...]> [--where field=value ...] [--fields a,b]',
  '                                            entities of the kinds in collection order: address and summary; --where keeps entities whose field',
  '                                            (or list field) holds one of the comma-separated values (field!=value: none of them; field=: empty),',
  '                                            repeatable; --fields adds the values of those fields as columns',
  '  show <dir> <address> [--brief] [--sections a,b]  entity file; an address with # shows a list item',
  '  card <dir> <address>                      card: summary, condition, embeddings, hierarchy, references in both directions',
  '  refs <dir> <address> [--in] [--out] [--rel relation] [--kind kind]  edges of an entity with their condition; an address with # = only that item',
  '  path <dir> <address>                      ancestors from the root',
  '  subtree <dir> <address> [--depth N]       descendants (3 levels by default)',
  '  impact <dir> <switch id>                  impact of a switch with its cost',
  '  changes <dir> [--since <revision | YYYY-MM-DD>] [--kind kind[,kind...]]',
  '                                            entities changed since a git revision or a day (14 days by default), uncommitted ones first:',
  '                                            address, status, date, commit, summary; file times when the project is not in git',
  '  concept <project dir> [concept id] [--features a,b,c | --selected] [--stage <stage id>] [--stages]',
  '  concept area <project dir> <kind/id> [--concept <id> | --name <name>] [--stage <id> | --new-stage <name>] [--remove] [--dry-run]',
  '                                            plans a tree area: writes plannedBy <concept>/<stage> on its first step (the same write as the app);',
  '                                            without --concept and --name the only concept of the project; --remove clears the own plannedBy;',
  '  concept area <project dir> <kind/id> --switch (--concept <id> | --name <name>) [--stage <id> | --new-stage <name>] [--set key=value ...] [--dry-run]',
  '                                            gives a tree area its switch and puts it into a concept and stage; --dry-run prints the plan',
  '                                            without an id: concepts as id, status, feature count, stage count, name; with an id: a Markdown brief of its features',
  '                                            for a coding agent (--features: only these; --selected: only the ones ticked in the app, from ui/state.json;',
  '                                            --stage: only that stage; --stages: one line per stage: address, feature count, name)',
  '  new <target dir> --id <id> --name <name> [--template <id> | --copy <project dir>] [--registry <file>]',
  '                                            new project (the empty template by default); adds it to the given registry, or to the default one when it exists',
  '  map-brief <project dir> [--repo <id>] [--since <rev>]',
  '                                            read-only brief for updating the map: tracked repositories, commits and files since the mapped commit,',
  '                                            planned scope with built marks and the mapping rules',
  '  hook <project dir> --repo <id> [--format skill|agents] [--out <file> | --out-dir <skill dir>] [--force]',
  '                                            instructions for the application repository that keep the map current: a requil-sync SKILL.md or an',
  '                                            AGENTS.md section as one text (stdout or --out), or with --out-dir the requil-sync skill folder',
  '                                            (SKILL.md and scripts/requil-sync.sh, which finds the map and the tool on any machine)',
  '  pack list | pack show <pack id>          kind packs from templates/packs: id, version, name, contents; show: manifest, README, files',
  '  pack add <project dir> <pack id> [--samples] [--skip-existing] [--dry-run]',
  '                                            adds a pack to an existing project; --dry-run prints the plan; a refusal (missing kinds, conflicts) exits with code 1',
  '  entity new <project dir> <kind> [--id <id>] [--under <kind/id>] [--after <kind/id>] [--set key=value ...]',
  '                                            creates an entity: validated like check (required fields, enums, refs), the id from --id or a slug of the title field,',
  '                                            appended to _order.yaml; a list field takes comma-separated values; refused on errors or an existing id (exit code 1);',
  '                                            --under adds it as a child of that entity (its children field, or the parent reference of the new one),',
  '                                            --after places it right after that sibling (or that root in _order.yaml), in the same validated write',
  '  entity set <project dir> <kind/id> [--set key=value ...] [--unset key ...]',
  '                                            changes fields of an entity in place (comments, key order, sections and the body stay), validated like entity new',
  '  entity rm <project dir> <kind/id> [--force]  deletes an entity and its _order.yaml line; refused while other entities still reference it, unless --force',
  '  skills list                                agent skills from the repository skills/ folder: name and first sentence of the description',
  '  skills install [--project <dir> | --user] [--agent claude|codex|all] [--link] [--force] [--dry-run] [names...]',
  '                                            copies (or links) skills into <dir>/.claude/skills (claude) or <dir>/.agents/skills (codex); --user uses the',
  '                                            home directory, or REQUIL_HOME when set; refuses to overwrite an edited copy without --force (exit code 1)',
  '  skills status [--project <dir> | --user] [--agent claude|codex|all] [names...]',
  '                                            per skill and target: up to date, behind (an unedited older install), differs or missing',
  'Address: kind/id, kind/id#list.key. Common query flags: --limit N (40; 0 = count only), --offset N, --budget CHARS (6000), --json (compact JSON). Unknown flag: exit code 1.',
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
