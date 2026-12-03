export const SWEEP_SEED = 7;

export const createLcg = (seed) => {
  let value = seed;
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return value / 2147483648;
  };
};

export const pickOne = (random, items) => items[Math.floor(random() * items.length)];

export const sampleOf = (random, items, count) => {
  if (items.length <= count) return [...items];
  const pool = [...items];
  const picked = [];
  while (picked.length < count) picked.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  return picked;
};
