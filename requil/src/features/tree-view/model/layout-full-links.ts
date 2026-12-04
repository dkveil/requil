import type { TreeFullLayout } from '@core/views/tree-view.schema';
import type { TreeNode } from './build-tree-nodes';
import type { JoinedLink } from './joined-links';
import { laneOfTargets, routeLink, type Box, type LinkGeometry, type LinkShape } from './route-links';

export type CardBox = { left: number; top: number; height: number };

type FullLinksParams = {
  links: JoinedLink[];
  cards: Map<string, CardBox>;
  headings: { left: number; top: number; text: string }[];
  labelOf: (node: TreeNode) => string;
  constants: TreeFullLayout;
};

const HEADING_CHAR_PX = 10;
const LANE_OUT_PX = 8;
const LANE_IN_PX = 10;
const LANE_STEP_PX = 4;
const CHANNEL_PX = 12;
const MARGIN_PX = 10;
const ENTRY_DROP_PX = 14;
const LABEL_CHAR_PX = 5.9;
const LABEL_PADDING_PX = 12;

export const layoutFullLinks = ({ links, cards, headings, labelOf, constants }: FullLinksParams): LinkShape[] => {
  if (!links.length) return [];
  const boxOf = (card: CardBox): Box => ({ left: card.left, top: card.top, right: card.left + constants.cardWidth, bottom: card.top + card.height });
  const obstacles = [
    ...[...cards.values()].map(boxOf),
    ...headings.map((heading) => ({ left: heading.left, top: heading.top, right: heading.left + heading.text.length * HEADING_CHAR_PX, bottom: heading.top + constants.headingHeight })),
  ];
  const geometry: LinkGeometry = {
    laneOut: LANE_OUT_PX,
    laneIn: LANE_IN_PX,
    laneStep: LANE_STEP_PX,
    channel: CHANNEL_PX,
    margin: MARGIN_PX,
    radius: constants.cornerRadius,
    charWidth: LABEL_CHAR_PX,
    labelPadding: LABEL_PADDING_PX,
  };
  const laneOf = laneOfTargets(links);
  return links.flatMap((link) => {
    const from = cards.get(link.from.id);
    const to = cards.get(link.to.id);
    if (!from || !to) return [];
    return [
      routeLink({
        link,
        label: labelOf(link.via),
        source: { exitX: from.left + constants.cardWidth, exitY: from.top + constants.anchorY },
        target: { box: boxOf(to), entryY: to.top + constants.anchorY + ENTRY_DROP_PX },
        lane: laneOf(link),
        obstacles,
        geometry,
      }),
    ];
  });
};
