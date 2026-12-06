import { fillLabel, type MapPanelLabels } from '@core/views';

export type StageMeta = { on: string; onHint: string; built: string | null; builtHint: string; builtShare: number; isDone: boolean };

type StageCounts = { ticked: string[]; total: number; nodes: number; built: number };

const PERCENT = 100;

export const fraction = (part: number, whole: number) => `${part}/${whole}`;

export const stageMetaOf = ({ ticked, total, nodes, built }: StageCounts, labels: MapPanelLabels): StageMeta => {
  const isDone = nodes > 0 && built === nodes;
  return {
    on: fraction(ticked.length, total),
    onHint: fillLabel(labels.onHint, { on: ticked.length, total }),
    built: nodes > 0 ? fraction(built, nodes) : null,
    builtHint: isDone ? fillLabel(labels.doneHint, { total: nodes }) : fillLabel(labels.builtHint, { built, total: nodes }),
    builtShare: nodes > 0 ? Math.round((built / nodes) * PERCENT) : 0,
    isDone,
  };
};
