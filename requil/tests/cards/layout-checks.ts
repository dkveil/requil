import { autoLayout } from '@features/graph-view/model/auto-layout';
import { columnLefts } from '@features/graph-view/model/column-lefts';
import { edgePath } from '@features/graph-view/model/edge-path';
import { kindColumnsLayout } from '@features/graph-view/model/kind-columns-layout';
import type { Check } from './template-tree';

const CARD = { width: 280, anchorY: 18, grid: 20 };
const EDGE = { sameColumnBend: 70, minBend: 40, dotRadius: 3 };
const LAYOUT = { mode: 'tree' as const, label: 'Arrange', title: '', left: 60, top: 100, columnWidth: 360, gap: 40 };
const snap = (value: number) => Math.round(value / CARD.grid) * CARD.grid;

const legacyEdge = (source: { left: number; top: number }, target: { left: number; top: number }, fromY: number) => {
  const toY = target.top + CARD.anchorY;
  const isSameColumn = Math.abs(target.left - source.left) < CARD.width;
  const isLeftwards = !isSameColumn && target.left < source.left;
  const fromX = isLeftwards ? source.left : source.left + CARD.width;
  const toX = isLeftwards || isSameColumn ? target.left + CARD.width : target.left;
  const bend = isSameColumn ? EDGE.sameColumnBend : Math.max(EDGE.minBend, Math.abs(toX - fromX) / 2) * (isLeftwards ? -1 : 1);
  const bendBack = isSameColumn ? -bend : bend;
  return { d: `M${fromX},${fromY} C${fromX + bend},${fromY} ${toX - bendBack},${toY} ${toX},${toY}`, cx: toX, cy: toY };
};

const edgeChecks = (): Check[] => {
  const pairs: [{ left: number; top: number }, { left: number; top: number }][] = [
    [{ left: 0, top: 0 }, { left: 400, top: 100 }],
    [{ left: 400, top: 0 }, { left: 0, top: 300 }],
    [{ left: 0, top: 0 }, { left: 100, top: 300 }],
    [{ left: 100, top: 400 }, { left: 0, top: 0 }],
  ];
  const differing = pairs.filter(([source, target]) => {
    const current = edgePath({ source: { ...source, width: CARD.width }, target: { ...target, width: CARD.width }, fromY: source.top + 40, card: CARD, edge: EDGE });
    return JSON.stringify(current) !== JSON.stringify(legacyEdge(source, target, source.top + 40));
  });
  const wide = edgePath({ source: { left: 0, top: 0, width: 400 }, target: { left: 600, top: 0, width: 280 }, fromY: 18, card: CARD, edge: EDGE });
  return [
    { label: `edges: default widths give the same paths as before (${pairs.length - differing.length}/${pairs.length})`, ok: !differing.length, detail: JSON.stringify(differing) },
    { label: 'edges: a wider source card attaches at its real right edge', ok: wide.d.startsWith('M400,18 '), detail: wide.d },
  ];
};

const layoutChecks = (): Check[] => {
  const ids = ['root', 'child', 'leaf'];
  const heights = { root: 100, child: 100, leaf: 100 };
  const links: [string, string][] = [['root', 'child'], ['child', 'leaf']];
  const plain = autoLayout({ ids, heights, links, satellites: [], config: LAYOUT, snap });
  const wide = autoLayout({ ids, heights, widths: { child: 500 }, links, satellites: [], config: LAYOUT, snap });
  const kinds = kindColumnsLayout({ columns: [['a'], ['b'], ['c']], heights: { a: 50, b: 50, c: 50 }, widths: { a: 420 }, links: [], config: LAYOUT, snap });
  const lefts = columnLefts({ columnOf: { a: 0, b: 1 }, widths: {}, left: 60, columnWidth: 360, gap: 40 });
  return [
    { label: 'arrange: without template cards the columns stay at left + n * columnWidth', ok: plain.child?.x === 420 && plain.leaf?.x === 780 && lefts(1) === 420, detail: JSON.stringify(plain) },
    { label: 'arrange (tree): a wide card pushes the next column by its width + gap', ok: wide.child?.x === 420 && wide.leaf?.x === 960, detail: JSON.stringify(wide) },
    { label: 'arrange (kinds): a wide card pushes the next column by its width + gap', ok: kinds.b?.x === 520 && kinds.c?.x === 880, detail: JSON.stringify(kinds) },
  ];
};

export const geometryChecks = (): Check[] => [...edgeChecks(), ...layoutChecks()];
