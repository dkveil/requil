const FEW_MIN = 2;
const FEW_MAX = 4;
const TEENS_MIN = 12;
const TEENS_MAX = 14;
const DECIMAL_BASE = 10;
const HUNDRED_BASE = 100;

export const pluralFormPl = (count: number, one: string, few: string, many: string): string => {
  if (count === 1) return one;
  const lastDigit = count % DECIMAL_BASE;
  const lastTwoDigits = count % HUNDRED_BASE;
  const isFew = lastDigit >= FEW_MIN && lastDigit <= FEW_MAX && (lastTwoDigits < TEENS_MIN || lastTwoDigits > TEENS_MAX);
  return isFew ? few : many;
};

export const pluralPl = (count: number, one: string, few: string, many: string): string =>
  `${count} ${pluralFormPl(count, one, few, many)}`;
