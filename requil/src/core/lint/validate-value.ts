import type { FieldDef } from '@core/model';
import { isRecord, isWebUrl } from '@core/data';
import { checkCommonKeys, commonKeys } from './check-common-keys';
import { checkRef, checkRefValue, type Siblings } from './check-ref';
import { joinPath, report, type LintContext } from './lint-context';

type ObjectShape = { fields: Record<string, FieldDef>; open?: boolean; idField?: string | false };

const typeError = (context: LintContext, path: string, expected: string) =>
  report(context, 'error', 'type', path, `expected: ${expected}.`);

const checkChildren = (context: LintContext, kind: string, value: unknown, path: string) => {
  if (!Array.isArray(value)) {
    typeError(context, path, 'list of ids');
    return;
  }
  value.forEach((item, index) => {
    const itemPath = joinPath(path, index);
    if (!checkRefValue(context, [kind], item, itemPath) || typeof item !== 'string') return;
    const key = `${kind}:${item}`;
    const parents = context.parents.get(key) ?? [];
    parents.push(`${context.entity.kind}:${context.entity.id}`);
    context.parents.set(key, parents);
  });
};

const checkEmbed = (context: LintContext, kind: string, value: unknown, path: string) => {
  const def = context.bundle.kinds[kind];
  if (!def) return;
  if (!isRecord(value)) {
    typeError(context, path, `object of kind ${kind}`);
    return;
  }
  validateObject(context, value, { fields: def.fields, open: def.open, idField: def.idField }, path);
};

const checkMap = (context: LintContext, def: Extract<FieldDef, { type: 'map' }>, value: unknown, path: string) => {
  if (!isRecord(value)) {
    typeError(context, path, 'map');
    return;
  }
  for (const [key, item] of Object.entries(value)) {
    const itemPath = joinPath(path, key);
    if (def.keys) checkRefValue(context, [def.keys.kind], key, itemPath);
    validateValue(context, def.of, item, itemPath, null);
  }
};

export const validateValue = (context: LintContext, def: FieldDef, value: unknown, path: string, siblings: Siblings | null): void => {
  if (value == null) return;
  switch (def.type) {
    case 'string':
    case 'text':
      if (typeof value !== 'string') typeError(context, path, 'text');
      return;
    case 'number':
      if (typeof value !== 'number' || Number.isNaN(value)) typeError(context, path, 'number');
      return;
    case 'boolean':
      if (typeof value !== 'boolean') typeError(context, path, 'true or false');
      return;
    case 'url':
      if (!isWebUrl(value)) report(context, 'error', 'url-invalid', path, `expected an absolute http or https URL, got “${String(value)}”.`);
      return;
    case 'any':
      return;
    case 'enum':
      if (!def.values.some((option) => option.value === value)) {
        report(context, 'error', 'enum-value', path, `value “${String(value)}” is not on the list: ${def.values.map((option) => option.value).join(', ')}.`);
      }
      return;
    case 'ref':
      checkRef(context, def, value, path, siblings);
      return;
    case 'list':
      if (!Array.isArray(value)) {
        typeError(context, path, 'list');
        return;
      }
      value.forEach((item, index) => validateValue(context, def.of, item, joinPath(path, index), null));
      return;
    case 'object':
      if (!isRecord(value)) {
        typeError(context, path, 'object');
        return;
      }
      validateObject(context, value, { fields: def.fields, open: def.open }, path);
      return;
    case 'map':
      checkMap(context, def, value, path);
      return;
    case 'children':
      checkChildren(context, def.kind, value, path);
      return;
    case 'embed':
      checkEmbed(context, def.kind, value, path);
      return;
  }
};

export const validateObject = (context: LintContext, data: Record<string, unknown>, shape: ObjectShape, path: string) => {
  checkCommonKeys(context, data, path);
  const allowed = new Set(commonKeys(context));
  if (shape.idField) allowed.add(shape.idField);
  const siblings: Siblings = { data, fields: shape.fields };
  for (const [key, def] of Object.entries(shape.fields)) {
    const value = data[key];
    if (value == null) {
      if (def.required) report(context, 'error', 'required', joinPath(path, key), 'required field is missing.');
      continue;
    }
    validateValue(context, def, value, joinPath(path, key), siblings);
  }
  if (shape.open) return;
  for (const key of Object.keys(data)) {
    if (!(key in shape.fields) && !allowed.has(key)) report(context, 'warning', 'unknown-key', joinPath(path, key), 'unknown key.');
  }
};
