type Schema = Record<string, unknown>;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value != null && !Array.isArray(value);

const typeOf = (value: unknown) => {
  if (Array.isArray(value)) return 'array';
  if (value === null) return 'null';
  if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'number';
  return typeof value;
};

const matchesType = (expected: unknown, value: unknown) => {
  const actual = typeOf(value);
  return expected === actual || (expected === 'number' && actual === 'integer');
};

const resolveRef = (root: Schema, ref: string): Schema => {
  const target = ref
    .replace(/^#\//, '')
    .split('/')
    .reduce<unknown>((node, key) => (isRecord(node) ? node[key] : null), root);
  if (!isRecord(target)) throw new Error(`json-schema: unresolved $ref ${ref}`);
  return target;
};

const objectErrors = (root: Schema, schema: Schema, value: Record<string, unknown>, at: string): string[] => {
  const properties = isRecord(schema.properties) ? schema.properties : {};
  const required = Array.isArray(schema.required) ? schema.required : [];
  return [
    ...required.filter((key) => !(String(key) in value)).map((key) => `${at}: ${String(key)} is required`),
    ...(schema.additionalProperties === false
      ? Object.keys(value).filter((key) => !(key in properties)).map((key) => `${at}: ${key} is not allowed`)
      : []),
    ...Object.entries(value).flatMap(([key, item]) => {
      const property = properties[key];
      return isRecord(property) ? schemaErrors(root, property, item, `${at}.${key}`) : [];
    }),
  ];
};

const keywordErrors = (root: Schema, schema: Schema, value: unknown, at: string): string[] => {
  const errors: string[] = [];
  if ('const' in schema && value !== schema.const) errors.push(`${at}: must be ${JSON.stringify(schema.const)}`);
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) errors.push(`${at}: must be one of ${schema.enum.join(', ')}`);
  if ('type' in schema && !matchesType(schema.type, value)) return [...errors, `${at}: must be ${String(schema.type)}`];
  if (typeof value === 'string') {
    if (typeof schema.minLength === 'number' && value.length < schema.minLength) errors.push(`${at}: shorter than ${schema.minLength}`);
    if (typeof schema.pattern === 'string' && !new RegExp(schema.pattern, 'u').test(value)) errors.push(`${at}: does not match ${schema.pattern}`);
  }
  if (typeof value === 'number' && typeof schema.minimum === 'number' && value < schema.minimum) errors.push(`${at}: below ${schema.minimum}`);
  if (Array.isArray(value) && isRecord(schema.items)) {
    const items = schema.items;
    value.forEach((item, index) => errors.push(...schemaErrors(root, items, item, `${at}[${index}]`)));
  }
  if (isRecord(value)) errors.push(...objectErrors(root, schema, value, at));
  return errors;
};

const combinatorErrors = (root: Schema, schema: Schema, value: unknown, at: string): string[] => {
  const errors: string[] = [];
  if (Array.isArray(schema.allOf)) {
    for (const part of schema.allOf) if (isRecord(part)) errors.push(...schemaErrors(root, part, value, at));
  }
  if (isRecord(schema.if) && isRecord(schema.then) && !schemaErrors(root, schema.if, value, at).length) {
    errors.push(...schemaErrors(root, schema.then, value, at));
  }
  if (isRecord(schema.not) && !schemaErrors(root, schema.not, value, at).length) errors.push(`${at}: must not match ${JSON.stringify(schema.not)}`);
  return errors;
};

export const schemaErrors = (root: Schema, schema: Schema, value: unknown, at = '$'): string[] => {
  if (typeof schema.$ref === 'string') return schemaErrors(root, resolveRef(root, schema.$ref), value, at);
  return [...keywordErrors(root, schema, value, at), ...combinatorErrors(root, schema, value, at)];
};

export const validateJsonSchema = (schema: Schema, value: unknown) => schemaErrors(schema, schema, value);
