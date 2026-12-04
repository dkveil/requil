import { splitItemPath } from '@core/data';
import { keyFieldOf } from '@core/index';
import type { FieldDef } from '@core/model';

export type FieldRow = { path: string; type: string; required: boolean; description: string; listKey: string | null };

export const describeType = (def: FieldDef): string => {
  switch (def.type) {
    case 'enum':
      return `enum: ${def.values.map((option) => (option.label ? `${option.value} (${option.label})` : option.value)).join(', ')}`;
    case 'ref': {
      const target = [...(def.kind ? [def.kind] : []), ...(def.kinds ?? [])].join(' | ');
      const options = [
        def.by ? `by field ${def.by}` : '',
        def.separator ? `form id${def.separator}${def.item ? splitItemPath(def.item).key ?? def.item : 'item'}` : def.item ? `item ${def.item}` : '',
        def.also?.length ? `also: ${def.also.join(', ')}` : '',
        def.loose ? 'text outside entities allowed' : '',
      ].filter(Boolean);
      return options.length ? `ref -> ${target}, ${options.join(', ')}` : `ref -> ${target}`;
    }
    case 'list':
      return `list: ${describeType(def.of)}`;
    case 'object':
      return def.open ? 'object (open)' : 'object';
    case 'map':
      return `map ${def.keys ? `(key: ref -> ${def.keys.kind})` : '(key: text)'}: ${describeType(def.of)}`;
    case 'children':
      return `children: list of ids -> ${def.kind}`;
    case 'embed':
      return `embed: a ${def.kind} entity inside`;
    default:
      return def.type;
  }
};

const nestedRows = (def: FieldDef, path: string): FieldRow[] => {
  if (def.type === 'list') return nestedRows(def.of, `${path}[]`);
  if (def.type === 'map') return nestedRows(def.of, `${path}{}`);
  if (def.type === 'object') return fieldRows(def.fields, `${path}.`);
  return [];
};

export const fieldRows = (fields: Record<string, FieldDef>, prefix = ''): FieldRow[] =>
  Object.entries(fields).flatMap(([key, def]) => {
    const path = `${prefix}${key}`;
    const row: FieldRow = {
      path,
      type: def.export === false ? `${describeType(def)}, kept out of exports` : describeType(def),
      required: !!def.required,
      description: def.description ?? '',
      listKey: def.type === 'list' ? keyFieldOf(def.of) : null,
    };
    return [row, ...nestedRows(def, path)];
  });
