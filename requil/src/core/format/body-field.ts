import type { EntityData } from '@core/model';

import { joinFile } from './front-matter';

const NEWLINE = '\n';

export const readBodyValue = (body: string): string => {
  const withoutHead = body.startsWith(NEWLINE) ? body.slice(NEWLINE.length) : body;
  const value = withoutHead.endsWith(NEWLINE) ? withoutHead.slice(0, -NEWLINE.length) : withoutHead;
  return value.trim() ? value : '';
};

export const joinBodyFile = (frontMatter: string, value: string) => {
  const head = joinFile(frontMatter, []);
  return value ? `${head}${NEWLINE}${value}${NEWLINE}` : head;
};

export const splitBodyField = (data: EntityData, field: string): { front: EntityData; value: string } => {
  const value = data[field];
  if (typeof value !== 'string') return { front: data, value: '' };
  const front = Object.fromEntries(Object.entries(data).filter(([key]) => key !== field));
  return { front, value };
};
