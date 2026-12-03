type ColumnSpacing = { left: number; columnWidth: number; gap: number };

type ColumnLeftsParams = ColumnSpacing & { columnOf: Record<string, number>; widths: Record<string, number> };

export const columnStep = (widest: number, { columnWidth, gap }: ColumnSpacing) => (widest > 0 ? Math.max(columnWidth, widest + gap) : columnWidth);

export const columnLefts = ({ columnOf, widths, ...spacing }: ColumnLeftsParams): ((column: number) => number) => {
  const widest: number[] = [];
  for (const [id, column] of Object.entries(columnOf)) widest[column] = Math.max(widest[column] ?? 0, widths[id] ?? 0);
  const lefts = [spacing.left];
  for (let column = 0; column < widest.length; column += 1) lefts.push((lefts[column] ?? spacing.left) + columnStep(widest[column] ?? 0, spacing));
  return (column) => lefts[column] ?? spacing.left + column * spacing.columnWidth;
};
