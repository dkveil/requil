export type LinkQuery = { start: number; query: string };

const LINK_OPEN = '[[';
const BLOCKED_QUERY = /[[\]|\n]/;
const MAX_QUERY_CHARS = 64;
const OPEN_LINK_TAIL = /^[^[\]|\n]*\]\]/;

export const findLinkQuery = (text: string, caret: number): LinkQuery | null => {
  const before = text.slice(0, caret);
  const start = before.lastIndexOf(LINK_OPEN);
  if (start < 0) return null;
  const query = before.slice(start + LINK_OPEN.length);
  return query.length > MAX_QUERY_CHARS || BLOCKED_QUERY.test(query) ? null : { start, query };
};

export const linkReplaceEnd = (text: string, caret: number) => {
  const tail = OPEN_LINK_TAIL.exec(text.slice(caret));
  return tail ? caret + tail[0].length : caret;
};

export const wikilinkText = (link: string) => `${LINK_OPEN}${link}]]`;
