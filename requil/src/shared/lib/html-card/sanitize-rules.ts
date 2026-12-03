export const ALLOWED_TAGS = new Set([
  'div', 'span', 'section', 'header', 'footer', 'article', 'aside', 'nav', 'figure', 'figcaption',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'blockquote', 'pre', 'address',
  'b', 'strong', 'i', 'em', 'u', 's', 'small', 'mark', 'code', 'kbd', 'samp', 'var', 'sub', 'sup', 'abbr', 'cite', 'q', 'time', 'del', 'ins',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'table', 'caption', 'colgroup', 'col', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  'a', 'img',
]);

export const VOID_TAGS = new Set(['br', 'hr', 'col', 'img']);

const GLOBAL_ATTRIBUTES = new Set(['class', 'title', 'style', 'role', 'lang', 'dir']);

const TAG_ATTRIBUTES: Record<string, Set<string>> = {
  a: new Set(['href']),
  img: new Set(['src', 'alt', 'width', 'height']),
  td: new Set(['colspan', 'rowspan', 'headers']),
  th: new Set(['colspan', 'rowspan', 'headers', 'scope', 'abbr']),
  col: new Set(['span']),
  colgroup: new Set(['span']),
  ol: new Set(['start', 'reversed', 'type']),
  li: new Set(['value']),
  time: new Set(['datetime']),
  del: new Set(['datetime']),
  ins: new Set(['datetime']),
};

export const EACH_ATTRIBUTE = 'data-each';
export const IF_ATTRIBUTE = 'data-if';

const ATTRIBUTE_NAME_PATTERN = /^[a-z][a-z0-9._-]*$/;
const TOOL_DATA_PREFIX = 'data-bp-';
const DATA_PREFIX = 'data-';
const ARIA_PREFIX = 'aria-';
const URL_ATTRIBUTES = new Set(['href', 'src']);
const SPACE_CODE = 32;
const DELETE_CODE = 127;
const LAST_CONTROL_CODE = 159;
const SCRIPT_MARKERS = ['javascript:', 'vbscript:', 'expression('];
const STYLE_MARKERS = [...SCRIPT_MARKERS, 'image-set(', 'behavior:', '-moz-binding', '@import'];
const SCHEME_PATTERN = /^([a-z][a-z0-9+.-]*):/;
const ALLOWED_LINK_SCHEMES = new Set(['http', 'https', 'mailto']);
const IMAGE_DATA_PREFIX = 'data:image/';
const STYLE_ATTRIBUTE = 'style';
const URL_FUNCTION_PATTERN = /url\(\s*(['"]?)(.*?)\1\s*\)/g;
const DATA_URL_PREFIX = 'data:';

export const isAllowedAttribute = (tag: string, name: string): boolean => {
  if (!ATTRIBUTE_NAME_PATTERN.test(name) || name.startsWith('on') || name.startsWith(TOOL_DATA_PREFIX)) return false;
  if (name.startsWith(DATA_PREFIX) || name.startsWith(ARIA_PREFIX)) return true;
  return GLOBAL_ATTRIBUTES.has(name) || !!TAG_ATTRIBUTES[tag]?.has(name);
};

const isIgnoredInValue = (char: string) => {
  const code = char.charCodeAt(0);
  return code <= SPACE_CODE || (code >= DELETE_CODE && code <= LAST_CONTROL_CODE);
};

const normalizedValue = (value: string) => [...value].filter((char) => !isIgnoredInValue(char)).join('').toLowerCase();

const hasMarker = (value: string, markers: string[]) => markers.some((marker) => value.includes(marker));

const isSafeUrl = (tag: string, name: string, value: string) => {
  if (tag === 'img' && name === 'src') return value.startsWith(IMAGE_DATA_PREFIX);
  const scheme = SCHEME_PATTERN.exec(value)?.[1];
  return !scheme || ALLOWED_LINK_SCHEMES.has(scheme);
};

const hasRemoteUrl = (css: string) => [...css.matchAll(URL_FUNCTION_PATTERN)].some((match) => !(match[2] ?? '').trim().toLowerCase().startsWith(DATA_URL_PREFIX));

export const isSafeAttributeValue = (tag: string, name: string, value: string): boolean => {
  const normalized = normalizedValue(value);
  if (name === STYLE_ATTRIBUTE) return !hasMarker(normalized, STYLE_MARKERS) && !hasRemoteUrl(normalized);
  if (!URL_ATTRIBUTES.has(name)) return true;
  return !hasMarker(normalized, SCRIPT_MARKERS) && isSafeUrl(tag, name, normalized);
};

const IMPORT_PATTERN = /@import[^;{}]*;?/gi;
const AT_RULES_WITHOUT_BLOCK_PATTERN = /@(charset|namespace)[^;{}]*;?/gi;
const COMMENT_PATTERN = /\/\*[\s\S]*?(\*\/|$)/g;
const CSS_ESCAPE_PATTERN = /\\([0-9a-fA-F]{1,6}\s?|[\s\S])/g;
const UNSAFE_DECLARATION_PATTERN = /[^;{}]*(expression\s*\(|javascript:|vbscript:|behavior\s*:|-moz-binding|image-set\s*\()[^;{}]*;?/gi;
const QUOTE_PATTERN = /["']/;

const replaceRemoteUrls = (css: string) =>
  css.replace(URL_FUNCTION_PATTERN, (match: string, _quote: string, target: string) =>
    target.trim().toLowerCase().startsWith(DATA_URL_PREFIX) ? match : 'none',
  );

const hasBalancedBraces = (css: string) => {
  let depth = 0;
  let quote = '';
  for (const char of css) {
    if (quote) {
      if (char === quote) quote = '';
      continue;
    }
    if (QUOTE_PATTERN.test(char)) quote = char;
    else if (char === '{') depth += 1;
    else if (char === '}') depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0 && !quote;
};

export const cleanCss = (css: string): string => {
  const cleaned = replaceRemoteUrls(
    css
      .replace(COMMENT_PATTERN, '')
      .replace(CSS_ESCAPE_PATTERN, '')
      .replace(IMPORT_PATTERN, '')
      .replace(AT_RULES_WITHOUT_BLOCK_PATTERN, '')
      .replace(UNSAFE_DECLARATION_PATTERN, ''),
  ).trim();
  return hasBalancedBraces(cleaned) ? cleaned : '';
};

export const cardTemplateSelector = (key: string) => `[data-bp-card-template="${key}"]`;

export const scopeCss = (css: string, key: string): string => (css ? `${cardTemplateSelector(key)}{\n${css}\n}` : '');
