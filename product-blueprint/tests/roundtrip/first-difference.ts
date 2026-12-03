const CONTEXT_CHARS = 120;

export const firstDifference = (expected: string, actual: string) => {
  const limit = Math.min(expected.length, actual.length);
  let index = 0;
  while (index < limit && expected[index] === actual[index]) index += 1;
  if (index === limit && expected.length === actual.length) return null;
  const line = expected.slice(0, index).split('\n').length;
  const around = (text: string) => JSON.stringify(text.slice(Math.max(0, index - CONTEXT_CHARS), index + CONTEXT_CHARS));
  return `pierwsza różnica na znaku ${index} (linia ${line}), długości ${expected.length} / ${actual.length}\n  wzorzec: ${around(expected)}\n  wynik:   ${around(actual)}`;
};
