import path from 'node:path';

const normalizeForCompare = (value: string) => {
  const resolved = path.resolve(value);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
};

export const relativeInside = (dir: string, file: string): string | null => {
  const relative = path.relative(normalizeForCompare(dir), normalizeForCompare(file));
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return relative;
};

export const isPathInside = (dir: string, file: string) => relativeInside(dir, file) != null;
