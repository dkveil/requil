export type Point = [number, number];

const MIN_CORNER_RADIUS_PX = 1;

const joinPoint = (point: readonly number[]) => point.join(' ');

export const roundPath = (points: Point[], radius: number) => {
  const [first] = points;
  const last = points[points.length - 1];
  if (!first || !last) return '';
  let path = `M${joinPoint(first)}`;
  for (let index = 1; index < points.length - 1; index += 1) {
    const before = points[index - 1];
    const corner = points[index];
    const after = points[index + 1];
    if (!before || !corner || !after) continue;
    const inLength = Math.hypot(corner[0] - before[0], corner[1] - before[1]);
    const outLength = Math.hypot(after[0] - corner[0], after[1] - corner[1]);
    const r = Math.min(radius, inLength / 2, outLength / 2);
    if (r < MIN_CORNER_RADIUS_PX) {
      path += ` L${joinPoint(corner)}`;
      continue;
    }
    const start = [corner[0] - ((corner[0] - before[0]) / inLength) * r, corner[1] - ((corner[1] - before[1]) / inLength) * r];
    const end = [corner[0] + ((after[0] - corner[0]) / outLength) * r, corner[1] + ((after[1] - corner[1]) / outLength) * r];
    path += ` L${joinPoint(start)} Q${joinPoint(corner)} ${joinPoint(end)}`;
  }
  return `${path} L${joinPoint(last)}`;
};
