import type { Position } from '@core/model';
import type { AutoLayoutConfig } from '@core/views';
import { columnLefts } from './column-lefts';

type KindColumnsParams = {
  columns: string[][];
  heights: Record<string, number>;
  widths?: Record<string, number>;
  links: [string, string][];
  config: AutoLayoutConfig;
  snap: (value: number) => number;
};

const HALF = 2;

export const kindColumnsLayout = ({ columns, heights, widths = {}, links, config, snap }: KindColumnsParams): Record<string, Position> => {
  const tops: Record<string, number> = {};
  const columnOf: Record<string, number> = {};
  const heightOf = (id: string) => heights[id] ?? 0;
  const neighborsOf = (id: string) => links.flatMap(([source, target]) => (source === id ? [target] : target === id ? [source] : []));
  const centerOf = (id: string) => {
    const top = tops[id];
    return top == null ? [] : [top + heightOf(id) / HALF];
  };
  const pullOf = (id: string) => {
    const centers = neighborsOf(id).flatMap(centerOf);
    return centers.length ? centers.reduce((sum, value) => sum + value, 0) / centers.length : null;
  };
  const orderByPull = (column: string[]) => {
    const pulls = new Map(column.map((id) => [id, pullOf(id)]));
    const linked = column.filter((id) => pulls.get(id) != null).sort((left, right) => (pulls.get(left) ?? 0) - (pulls.get(right) ?? 0));
    return [...linked, ...column.filter((id) => pulls.get(id) == null)];
  };

  columns
    .filter((column) => column.length)
    .forEach((column, index) => {
      let top = config.top;
      for (const id of index ? orderByPull(column) : column) {
        columnOf[id] = index;
        tops[id] = snap(top);
        top = snap(top) + heightOf(id) + config.gap;
      }
    });
  const leftOf = columnLefts({ columnOf, widths, left: config.left, columnWidth: config.columnWidth, gap: config.gap });
  return Object.fromEntries(Object.entries(columnOf).map(([id, index]) => [id, { x: leftOf(index), y: tops[id] ?? config.top }]));
};
