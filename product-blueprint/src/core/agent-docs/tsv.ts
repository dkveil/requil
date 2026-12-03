const CELL_BREAK_PATTERN = /[\t\r\n]+/g;
const CHARS_PER_TOKEN = 3.5;

export const tsvCell = (value: string | number) => String(value).replace(CELL_BREAK_PATTERN, ' ');

export const tsvFile = (headers: string[], rows: (string | number)[][]) =>
  `${[headers, ...rows].map((row) => row.map(tsvCell).join('\t')).join('\n')}\n`;

export const approxTokens = (text: string) => Math.round(text.length / CHARS_PER_TOKEN);
