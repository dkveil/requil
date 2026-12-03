const DELIMITER = '---';
const BYTE_ORDER_MARK = '﻿';

export type SplitFile = { frontMatter: string | null; body: string };

export const normalizeNewlines = (text: string) => text.replace(/\r\n?/g, '\n');

export const splitFrontMatter = (text: string): SplitFile => {
  const normalized = normalizeNewlines(text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text);
  const lines = normalized.split('\n');
  if (lines[0]?.trimEnd() !== DELIMITER) return { frontMatter: null, body: normalized };
  const closing = lines.findIndex((line, index) => index > 0 && line.trimEnd() === DELIMITER);
  if (closing < 0) return { frontMatter: null, body: normalized };
  const frontLines = lines.slice(1, closing);
  return {
    frontMatter: frontLines.length ? `${frontLines.join('\n')}\n` : '',
    body: lines.slice(closing + 1).join('\n'),
  };
};

export const joinFile = (frontMatter: string, blocks: string[]) => {
  const head = `${DELIMITER}\n${frontMatter}${frontMatter.endsWith('\n') || !frontMatter ? '' : '\n'}${DELIMITER}\n`;
  const parts = blocks.map((block) => block.trim()).filter(Boolean);
  return parts.length ? `${head}\n${parts.join('\n\n')}\n` : head;
};
