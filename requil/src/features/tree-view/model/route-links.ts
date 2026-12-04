import type { JoinedLink } from './joined-links';
import { roundPath, type Point } from './round-path';

export type Box = { left: number; top: number; right: number; bottom: number };

export type LinkLabel = { rectX: number; rectY: number; width: number; height: number; textX: number; textY: number; text: string };

export type LinkShape = { link: JoinedLink; d: string; head: string; label: LinkLabel | null };

export type LinkGeometry = {
  laneOut: number;
  laneIn: number;
  laneStep: number;
  channel: number;
  margin: number;
  radius: number;
  charWidth: number;
  labelPadding: number;
};

type Endpoint = { exitX: number; exitY: number };

type RouteInput = {
  link: JoinedLink;
  label: string;
  source: Endpoint;
  target: { box: Box; entryY: number };
  lane: number;
  obstacles: Box[];
  geometry: LinkGeometry;
};

const LANE_COUNT = 4;
const ARROW_GAP_PX = 6;
const HEAD_BACK_PX = 7;
const HEAD_TIP_PX = 1;
const HEAD_HALF_PX = 4;
const LABEL_HEIGHT_PX = 16;
const LABEL_SHIFT_PX = 8;
const LABEL_TEXT_DROP_PX = 4;

type Interval = [number, number];

const mergeIntervals = (intervals: Interval[]) => {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged: Interval[] = [];
  for (const interval of sorted) {
    const last = merged[merged.length - 1];
    if (last && interval[0] <= last[1]) last[1] = Math.max(last[1], interval[1]);
    else merged.push([interval[0], interval[1]]);
  }
  return merged;
};

export const freeChannel = (preferred: number, fromX: number, toX: number, obstacles: Box[], margin: number) => {
  const low = Math.min(fromX, toX);
  const high = Math.max(fromX, toX);
  const blocked = mergeIntervals(obstacles.filter((box) => box.right > low && box.left < high).map((box): Interval => [box.top - margin, box.bottom + margin]));
  const hit = blocked.find(([start, end]) => preferred > start && preferred < end);
  if (!hit) return preferred;
  const [above, below] = hit;
  if (above < 0) return below;
  return preferred - above <= below - preferred ? above : below;
};

const labelBox = (text: string, x: number, y: number, isBack: boolean, geometry: LinkGeometry): LinkLabel => {
  const width = text.length * geometry.charWidth + geometry.labelPadding;
  const rectX = isBack ? x - LABEL_SHIFT_PX - width : x + LABEL_SHIFT_PX;
  return { rectX, rectY: y - LABEL_HEIGHT_PX / 2, width, height: LABEL_HEIGHT_PX, textX: rectX + width / 2, textY: y + LABEL_TEXT_DROP_PX, text };
};

export const routeLink = ({ link, label, source, target, lane, obstacles, geometry }: RouteInput): LinkShape => {
  const offset = (lane % LANE_COUNT) * geometry.laneStep;
  const outX = source.exitX + geometry.laneOut + offset;
  const inX = target.box.left - geometry.laneIn - offset;
  const preferred = target.box.top - geometry.channel - offset;
  const channelY = freeChannel(preferred, outX, inX, obstacles, geometry.margin);
  const tipX = target.box.left;
  const entryY = target.entryY;
  const points: Point[] = [
    [source.exitX, source.exitY],
    [outX, source.exitY],
    [outX, channelY],
    [inX, channelY],
    [inX, entryY],
    [tipX - ARROW_GAP_PX, entryY],
  ];
  return {
    link,
    d: roundPath(points, geometry.radius),
    head: `M${tipX - HEAD_BACK_PX},${entryY - HEAD_HALF_PX} L${tipX - HEAD_TIP_PX},${entryY} L${tipX - HEAD_BACK_PX},${entryY + HEAD_HALF_PX}`,
    label: label ? labelBox(label, outX, channelY, inX < outX, geometry) : null,
  };
};

export const laneOfTargets = (links: JoinedLink[]) => {
  const lanes = new Map<string, number>();
  for (const link of links) if (!lanes.has(link.to.id)) lanes.set(link.to.id, lanes.size);
  return (link: JoinedLink) => lanes.get(link.to.id) ?? 0;
};
