const VALUE_FLAGS = new Set(['out', 'limit', 'offset', 'budget', 'kind', 'sections', 'rel', 'depth', 'id', 'name', 'template', 'copy', 'registry', 'features', 'stage', 'repo', 'since', 'format', 'set', 'project', 'agent', 'where', 'fields', 'unset', 'concept', 'new-stage', 'under', 'after', 'out-dir']);

export type ParsedArgs = { positional: string[]; flags: Record<string, string | true>; values?: Record<string, string[]> };

export const parseArgs = (args: string[]): ParsedArgs => {
  const positional: string[] = [];
  const flags: Record<string, string | true> = {};
  const values: Record<string, string[]> = {};
  const setFlag = (name: string, value: string | true) => {
    flags[name] = value;
    if (typeof value === 'string') (values[name] ??= []).push(value);
  };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? '';
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }
    const body = arg.slice(2);
    const equals = body.indexOf('=');
    const name = equals < 0 ? body : body.slice(0, equals);
    const inline = equals < 0 ? null : body.slice(equals + 1);
    const next = args[index + 1];
    if (inline != null) setFlag(name, inline);
    else if (next != null && !next.startsWith('--') && VALUE_FLAGS.has(name)) {
      setFlag(name, next);
      index += 1;
    } else setFlag(name, true);
  }
  return { positional, flags, values };
};

export const flagString = (parsed: ParsedArgs, name: string) => {
  const value = parsed.flags[name];
  return typeof value === 'string' ? value : null;
};

export const flagValues = (parsed: ParsedArgs, name: string): string[] => parsed.values?.[name] ?? [];
