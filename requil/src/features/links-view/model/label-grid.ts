export type Box = { left: number; top: number; right: number; bottom: number };

export const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

export const createGrid = (cell: number) => {
  const cells = new Map<string, Box[]>();
  const keysOf = (box: Box) => {
    const keys: string[] = [];
    for (let x = Math.floor(box.left / cell); x <= Math.floor(box.right / cell); x += 1) {
      for (let y = Math.floor(box.top / cell); y <= Math.floor(box.bottom / cell); y += 1) keys.push(`${x}:${y}`);
    }
    return keys;
  };
  return {
    isFree: (box: Box) => keysOf(box).every((key) => !(cells.get(key) ?? []).some((other) => overlaps(box, other))),
    add: (box: Box) =>
      keysOf(box).forEach((key) => {
        const list = cells.get(key);
        if (list) list.push(box);
        else cells.set(key, [box]);
      }),
  };
};
