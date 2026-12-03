import { isRecord } from '@core/data';
import type { CardTemplateScope, TemplateElement, TemplateNode } from '@shared/lib/html-card';

export type Check = { label: string; ok: boolean; detail?: string };

export const text = (value: string): TemplateNode => ({ type: 'text', text: value });

export const element = (tag: string, attributes: Record<string, string>, ...children: TemplateNode[]): TemplateElement => ({
  type: 'element',
  tag,
  attributes: Object.entries(attributes).map(([name, value]) => ({ name, value })),
  children,
});

export const check = (label: string, actual: string, expected: string): Check => ({
  label,
  ok: actual === expected,
  detail: `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
});

export const contains = (label: string, actual: string, present: string[], absent: string[]): Check => {
  const missing = present.filter((part) => !actual.includes(part));
  const found = absent.filter((part) => actual.toLowerCase().includes(part.toLowerCase()));
  return { label, ok: !missing.length && !found.length, detail: `missing ${JSON.stringify(missing)}, found ${JSON.stringify(found)} in ${JSON.stringify(actual)}` };
};

type PlainScope = { value: Record<string, unknown>; parent?: PlainScope };

const readPlain = (scope: PlainScope, path: string): unknown => {
  if (path.startsWith('^')) return scope.parent ? readPlain(scope.parent, path.slice(1)) : undefined;
  return scope.value[path];
};

export const plainScope = (value: Record<string, unknown>): PlainScope => ({ value });

export const PLAIN_ADAPTER: CardTemplateScope<PlainScope> = {
  fill: (scope, template) => template.replace(/\{([^{}]+)\}/g, (_match, path: string) => String(readPlain(scope, path.trim()) ?? '')),
  items: (scope, path) => {
    const list = readPlain(scope, path);
    if (!Array.isArray(list)) return [];
    return list.map((value, index) => ({
      scope: { value: isRecord(value) ? value : { value }, parent: scope },
      ...(index === 1 ? { className: 'bp-feature', feature: 'extra' } : {}),
    }));
  },
  isPresent: (scope, path) => {
    const value = readPlain(scope, path);
    return !(value == null || value === '' || value === false || (Array.isArray(value) && !value.length));
  },
};
