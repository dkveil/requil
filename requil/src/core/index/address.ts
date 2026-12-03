const KIND_SEPARATOR = '/';
const ITEM_SEPARATOR = '#';
const ALIAS_SEPARATOR = ':';

export type ParsedAddress = { alias: string | null; kind: string | null; id: string; item: string | null };

export const formatAddress = (kind: string, id: string) => `${kind}${KIND_SEPARATOR}${id}`;

export const formatLinkedAddress = (alias: string, kind: string, id: string) => `${alias}${ALIAS_SEPARATOR}${formatAddress(kind, id)}`;

export const formatItemAddress = (address: string, item: string) => `${address}${ITEM_SEPARATOR}${item}`;

export const baseAddress = (address: string) => {
  const hash = address.indexOf(ITEM_SEPARATOR);
  return hash < 0 ? address : address.slice(0, hash);
};

export const parseAddress = (text: string): ParsedAddress => {
  const hash = text.indexOf(ITEM_SEPARATOR);
  const head = hash < 0 ? text : text.slice(0, hash);
  const item = hash < 0 ? null : text.slice(hash + 1) || null;
  const aliasEnd = head.indexOf(ALIAS_SEPARATOR);
  const alias = aliasEnd > 0 ? head.slice(0, aliasEnd) : null;
  const local = alias ? head.slice(aliasEnd + 1) : head;
  const slash = local.indexOf(KIND_SEPARATOR);
  if (slash < 0) return { alias, kind: null, id: local, item };
  return { alias, kind: local.slice(0, slash), id: local.slice(slash + 1), item };
};

export const splitAlias = (value: string): { alias: string | null; id: string } => {
  const separator = value.indexOf(ALIAS_SEPARATOR);
  return separator > 0 ? { alias: value.slice(0, separator), id: value.slice(separator + 1) } : { alias: null, id: value };
};
