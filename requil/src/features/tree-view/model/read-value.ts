export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value != null && !Array.isArray(value);

export const readValue = (value: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((current, key) => (isRecord(current) ? current[key] : undefined), value);

export const readText = (value: unknown, path: string): string => {
  const found = readValue(value, path);
  return typeof found === 'string' ? found : '';
};

export const readItems = (value: unknown, path: string): unknown[] => {
  const found = readValue(value, path);
  return Array.isArray(found) ? found : [];
};

export const readIds = (value: unknown, path: string): string[] =>
  readItems(value, path).filter((item): item is string => typeof item === 'string');
