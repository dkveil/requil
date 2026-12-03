import { isRecord } from './record';

export const splitPath = (path: string) => path.split('.').filter(Boolean);

export const readPath = (value: unknown, path: string): unknown =>
  splitPath(path).reduce<unknown>((current, key) => {
    if (Array.isArray(current)) return current[Number(key)];
    return isRecord(current) ? current[key] : undefined;
  }, value);

export const readList = (value: unknown, path: string): unknown[] => {
  const found = readPath(value, path);
  return Array.isArray(found) ? found : [];
};

export const readStringList = (value: unknown, path: string): string[] =>
  readList(value, path).filter((item): item is string => typeof item === 'string');

export const readString = (value: unknown, path: string): string => {
  const found = readPath(value, path);
  return typeof found === 'string' ? found : '';
};

export const readText = (value: unknown, path: string): string => {
  const found = readPath(value, path);
  if (typeof found === 'string') return found;
  if (typeof found === 'number') return String(found);
  return '';
};

export const readNumber = (value: unknown, path: string): number => {
  const found = readPath(value, path);
  return typeof found === 'number' ? found : 0;
};

export const readListMap = (value: unknown, path: string): [string, unknown[]][] => {
  const found = readPath(value, path);
  if (!isRecord(found)) return [];
  return Object.entries(found).map(([key, list]) => [key, Array.isArray(list) ? list : []]);
};
