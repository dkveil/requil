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
        def.by ? `po polu ${def.by}` : '',
        def.separator ? `postać id${def.separator}${def.item ? splitItemPath(def.item).key ?? def.item : 'element'}` : def.item ? `element ${def.item}` : '',
        def.also?.length ? `też: ${def.also.join(', ')}` : '',
        def.loose ? 'tekst spoza bytów dozwolony' : '',
      ].filter(Boolean);
      return options.length ? `ref -> ${target}, ${options.join(', ')}` : `ref -> ${target}`;
    }
    case 'list':
      return `lista: ${describeType(def.of)}`;
    case 'object':
      return def.open ? 'obiekt (otwarty)' : 'obiekt';
    case 'map':
      return `mapa ${def.keys ? `(klucz: ref -> ${def.keys.kind})` : '(klucz: tekst)'}: ${describeType(def.of)}`;
    case 'children':
      return `children: lista id -> ${def.kind}`;
    case 'embed':
      return `embed: byt ${def.kind} w środku`;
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
      type: describeType(def),
      required: !!def.required,
      description: def.description ?? '',
      listKey: def.type === 'list' ? keyFieldOf(def.of) : null,
    };
    return [row, ...nestedRows(def, path)];
  });
