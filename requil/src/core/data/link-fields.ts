import type { Bundle, EntityData, KindDef } from '@core/model';

export type LinkField = { field: string; label: string; url: string; host: string; isDesign: boolean };

export type UrlFieldRef = { kind: string; field: string };

const WEB_PROTOCOLS = new Set(['http:', 'https:']);
const DESIGN_HOST = 'figma.com';
const WWW_PREFIX = 'www.';

const parseUrl = (value: string) => (URL.canParse(value) ? new URL(value) : null);

export const isWebUrl = (value: unknown): value is string => {
  if (typeof value !== 'string' || value.trim() !== value || !value) return false;
  const url = parseUrl(value);
  return !!url && WEB_PROTOCOLS.has(url.protocol) && !!url.hostname;
};

const withoutWww = (host: string) => (host.startsWith(WWW_PREFIX) ? host.slice(WWW_PREFIX.length) : host);

export const urlHost = (value: string) => withoutWww(parseUrl(value)?.hostname ?? '');

export const isDesignHost = (host: string) => host === DESIGN_HOST || host.endsWith(`.${DESIGN_HOST}`);

export const urlFieldsOfKind = (kind: KindDef | null | undefined): string[] =>
  Object.entries(kind?.fields ?? {}).flatMap(([key, def]) => (def.type === 'url' ? [key] : []));

export const urlFieldsOfBundle = (bundle: Bundle): UrlFieldRef[] =>
  Object.values(bundle.kinds).flatMap((kind) => urlFieldsOfKind(kind).map((field) => ({ kind: kind.id, field })));

export const linkFieldsOf = (kind: KindDef | null | undefined, data: EntityData): LinkField[] =>
  urlFieldsOfKind(kind).flatMap((field) => {
    const url = data[field];
    if (!isWebUrl(url)) return [];
    const host = urlHost(url);
    return [{ field, label: field, url, host, isDesign: isDesignHost(host) }];
  });
