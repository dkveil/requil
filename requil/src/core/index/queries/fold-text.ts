const COMBINING_MARKS_PATTERN = /\p{M}/gu;
const SPECIAL_LETTERS: Record<string, string> = { ł: 'l', Ł: 'l' };

export const foldText = (text: string) =>
  text
    .replace(/[łŁ]/g, (letter) => SPECIAL_LETTERS[letter] ?? letter)
    .normalize('NFD')
    .replace(COMBINING_MARKS_PATTERN, '')
    .toLowerCase();
