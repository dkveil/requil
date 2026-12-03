import { SCOPES } from './snapshot.mjs';

const GEOMETRY_KEY = 'geo';
const PATH_TOKEN = /-?\d*\.?\d+(?:e[-+]?\d+)?|[a-zA-Z]/gi;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isKeyed = (list) => list.length > 0 && list.every((item) => isObject(item) && typeof item.key === 'string') && new Set(list.map((item) => item.key)).size === list.length;

const labelOf = (item) => {
  if (typeof item === 'string') return 'text';
  if (!isObject(item)) return typeof item;
  return `${item.t ?? ''}${item.c ? `.${item.c.replace(/ /g, '.')}` : ''}`;
};

const pathsClose = (left, right, tolerance) => {
  const a = left.match(PATH_TOKEN) ?? [];
  const b = right.match(PATH_TOKEN) ?? [];
  if (a.length !== b.length) return false;
  return a.every((token, index) => {
    const other = b[index];
    const x = Number(token);
    const y = Number(other);
    if (Number.isNaN(x) || Number.isNaN(y)) return token === other;
    return Math.abs(x - y) <= tolerance;
  });
};

const createWalker = ({ tolerancePx, out, stats }) => {
  const push = (path, isGeometry, left, right) => out.push({ path, category: isGeometry ? 'geometry' : 'content', left, right });

  const walkKeyed = (left, right, path, isGeometry) => {
    const leftMap = new Map(left.map((item) => [item.key, item]));
    const rightMap = new Map(right.map((item) => [item.key, item]));
    const leftOrder = left.map((item) => item.key).filter((key) => rightMap.has(key));
    const rightOrder = right.map((item) => item.key).filter((key) => leftMap.has(key));
    const mismatch = leftOrder.findIndex((key, index) => key !== rightOrder[index]);
    stats.compared += 1;
    if (mismatch >= 0) push([...path, '(order)'], false, leftOrder.slice(mismatch, mismatch + 3), rightOrder.slice(mismatch, mismatch + 3));
    for (const [key, item] of leftMap) walk(item, rightMap.get(key), [...path, `[${key}]`], isGeometry);
    for (const [key, item] of rightMap) if (!leftMap.has(key)) walk(undefined, item, [...path, `[${key}]`], isGeometry);
  };

  const walkList = (left, right, path, isGeometry) => {
    if (isKeyed(left) && isKeyed(right)) return walkKeyed(left, right, path, isGeometry);
    const length = Math.max(left.length, right.length);
    for (let index = 0; index < length; index += 1) {
      walk(left[index], right[index], [...path, `[${index}:${labelOf(left[index] ?? right[index])}]`], isGeometry);
    }
  };

  const walk = (left, right, path, isGeometry) => {
    if (Array.isArray(left) && Array.isArray(right)) return walkList(left, right, path, isGeometry);
    if (isObject(left) && isObject(right)) {
      for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) walk(left[key], right[key], [...path, key], isGeometry || key === GEOMETRY_KEY);
      return;
    }
    stats.compared += 1;
    if (left === right) return;
    if (isGeometry && typeof left === 'number' && typeof right === 'number' && Math.abs(left - right) <= tolerancePx) return;
    if (isGeometry && typeof left === 'string' && typeof right === 'string' && pathsClose(left, right, tolerancePx)) return;
    push(path, isGeometry, left, right);
  };

  return walk;
};

export const diffSnapshots = (left, right, { tolerancePx }) => {
  const differences = [];
  const stats = { compared: 0 };
  for (const scope of SCOPES) {
    if (left[scope] == null && right[scope] == null) continue;
    const out = [];
    createWalker({ tolerancePx, out, stats })(left[scope], right[scope], [], false);
    differences.push(...out.map((item) => ({ scope, ...item, path: item.path.join('.').replace(/\.\[/g, '[') })));
  }
  return { differences, compared: stats.compared };
};
