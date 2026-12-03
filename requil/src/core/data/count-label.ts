export const countLabel = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`;
