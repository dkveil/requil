const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' };

export const decodeHtml = (value: string): string => value.replace(/&(amp|lt|gt|quot);/g, (entity) => ENTITIES[entity] ?? entity);

const all = (pattern: RegExp, text: string): RegExpExecArray[] => [...text.matchAll(pattern)];

const first = (pattern: RegExp, text: string): string => decodeHtml(pattern.exec(text)?.[1] ?? '');

const badgeCount = (chunk: string): number => Number(/<em class="open-badge">(\d+) [^<]*<\/em>/.exec(chunk)?.[1] ?? 0);

const parseRow = (chunk: string) => {
  if (chunk.startsWith(' choice')) {
    return {
      type: 'choice',
      active: first(/data-feature="([^"]*)"/, chunk),
      name: first(/<div class="choice-body"><span>([^<]*)<\/span>/, chunk),
      options: all(/<button role="radio" aria-checked="(true|false)" data-option="([^"]*)">([^<]*)<\/button>/g, chunk).map((match) => ({
        id: decodeHtml(match[2] ?? ''),
        label: decodeHtml(match[3] ?? ''),
        checked: match[1] === 'true',
      })),
      cost: first(/<small>([^<]*)<\/small>/, chunk),
      open: badgeCount(chunk),
    };
  }
  return {
    type: 'switch',
    id: first(/data-feature="([^"]*)"/, chunk),
    name: first(/<span>([^<]*)<small>/, chunk),
    on: /<input type="checkbox" value="[^"]*" checked>/.test(chunk),
    cost: first(/<small>([^<]*)<\/small>/, chunk),
    open: badgeCount(chunk),
  };
};

export const parsePanelHtml = (html: string) =>
  all(/<details data-group="([^"]*)"[^>]*><summary>[\s\S]*?<span>([^<]*)<\/span><\/summary><div>([\s\S]*?)<\/div><\/details>/g, html).map(
    (match) => ({
      name: decodeHtml(match[1] ?? ''),
      counter: match[2] ?? '',
      rows: (match[3] ?? '').split('<div class="row').slice(1).map(parseRow),
    }),
  );

export const parseSummaryHtml = (html: string) => ({
  openTotal: Number(/<b>(\d+)<\/b>/.exec(html)?.[1] ?? -1),
  balance: first(/<span>[^<]*<b>([^<]*)<\/b><\/span>/, html),
});

export const parseOpenQuestionsHtml = (html: string) => {
  const header = /<p>(\d+) [^<]*? (\d+) [^<]*<\/p>/.exec(html);
  const foundationBlock = /<ul class="links">([\s\S]*?)<\/ul>/.exec(html)?.[1] ?? '';
  return {
    total: Number(header?.[1] ?? -1),
    groupCount: Number(header?.[2] ?? -1),
    foundation: all(/data-details="decision:([^"]*)">([^<]*)<i>/g, foundationBlock).map((match) => ({
      id: decodeHtml(match[1] ?? ''),
      text: decodeHtml(match[2] ?? ''),
    })),
    groups: all(/<h3><button class="hop-feature" data-details="([^"]*)">([^<]*)<\/button><\/h3><ul>([\s\S]*?)<\/ul>/g, html).map((match) => ({
      id: decodeHtml(match[1] ?? ''),
      name: decodeHtml(match[2] ?? ''),
      lines: all(/<li>([^<]*)<\/li>/g, match[3] ?? '').map((line) => decodeHtml(line[1] ?? '')),
    })),
  };
};
