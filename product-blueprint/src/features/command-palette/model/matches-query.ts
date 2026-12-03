import { foldText } from '@core/index';

export const matchesQuery = (query: string, ...texts: string[]) => {
  const wanted = foldText(query.trim());
  return !wanted || texts.some((text) => foldText(text).includes(wanted));
};

export const matchRange = (text: string, query: string): [number, number] | null => {
  const wanted = foldText(query.trim());
  if (!wanted) return null;
  const start = foldText(text).indexOf(wanted);
  return start < 0 ? null : [start, start + wanted.length];
};
