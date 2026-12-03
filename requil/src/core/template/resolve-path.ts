import { childDef, findReferenced, isRecord, kindObjectDef } from '@core/data';
import type { Bundle, Entity, FieldDef } from '@core/model';

import type { TemplateScope } from './template-scope';

export type ResolvedValue = { value: unknown; def?: FieldDef };

type Cursor = ResolvedValue & { entity?: Entity };

const PARENT_MARK = '^';
const VARIABLE_MARK = '$';
const ID_KEY = 'id';

const follow = (bundle: Bundle, cursor: Cursor): Cursor => {
  const target = findReferenced(bundle, cursor.def, cursor.value);
  return target ? { value: target.data, def: kindObjectDef(bundle, target.kind), entity: target } : cursor;
};

const advance = (bundle: Bundle, cursor: Cursor, key: string): Cursor => {
  const current = follow(bundle, cursor);
  if (key === ID_KEY && current.entity && !isRecord(current.value)) return { value: current.entity.id };
  if (!isRecord(current.value)) return { value: undefined };
  const value = current.value[key];
  if (key === ID_KEY && value == null && current.entity) return { value: current.entity.id };
  return { value, def: childDef(current.def, key) };
};

const findVariable = (scope: TemplateScope | undefined, name: string): unknown => {
  for (let current = scope; current; current = current.parent) {
    if (current.vars && name in current.vars) return current.vars[name];
  }
  return undefined;
};

const climb = (scope: TemplateScope, levels: number): TemplateScope | undefined => {
  let current: TemplateScope | undefined = scope;
  for (let level = 0; level < levels && current; level += 1) current = current.parent;
  return current;
};

const countParentMarks = (path: string): number => {
  let count = 0;
  while (path[count] === PARENT_MARK) count += 1;
  return count;
};

const startCursor = (scope: TemplateScope, head: string): { cursor: Cursor; rest: string[] } =>
  head.startsWith(VARIABLE_MARK)
    ? { cursor: { value: findVariable(scope, head.slice(1)) }, rest: [] }
    : { cursor: { value: scope.value, def: scope.def, entity: scope.entity }, rest: [head] };

export const resolveValue = (bundle: Bundle, scope: TemplateScope, path: string): ResolvedValue => {
  const levels = countParentMarks(path);
  const target = climb(scope, levels);
  if (!target) return { value: undefined };
  const [head = '', ...tail] = path.slice(levels).split('.');
  const start = startCursor(target, head);
  const keys = [...start.rest, ...tail].filter(Boolean);
  const { value, def } = keys.reduce<Cursor>((cursor, key) => advance(bundle, cursor, key), start.cursor);
  return { value, def };
};

export const resolvePath = (bundle: Bundle, scope: TemplateScope, path: string): unknown => resolveValue(bundle, scope, path).value;
