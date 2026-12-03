const VALUE_FLAGS = new Set(['out', 'limit', 'offset', 'budget', 'kind', 'sections', 'rel', 'depth', 'id', 'name', 'template', 'copy', 'registry', 'features', 'stage', 'repo', 'since', 'format']);

export type ParsedArgs = { positional: string[]; flags: Record<string, string | true> };

export const parseArgs = (args: string[]): ParsedArgs => {
  const positional: string[] = [];
  const flags: Record<string, string | true> = {};
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? '';
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }
    const [name = '', inline] = arg.slice(2).split('=', 2);
    const next = args[index + 1];
    if (inline != null) flags[name] = inline;
    else if (next != null && !next.startsWith('--') && VALUE_FLAGS.has(name)) {
      flags[name] = next;
      index += 1;
    } else flags[name] = true;
  }
  return { positional, flags };
};

export const flagString = (parsed: ParsedArgs, name: string) => {
  const value = parsed.flags[name];
  return typeof value === 'string' ? value : null;
};
