import { conceptStages, stagePartAddress } from '@core/concepts';
import type { ConceptDef } from '@core/model';
import type { MapPanelLabels } from '@core/views';
import type { LitPartView } from '@features/concepts';
import type { PaletteItem } from './palette-item.types';

type BuildStageCommandsParams = {
  concepts: ConceptDef[];
  litStages: readonly string[];
  labels: MapPanelLabels;
  partsOf: (addresses: string[]) => LitPartView[];
  onToggle: (address: string) => void;
  onClear: () => void;
};

const COMMAND_META = 'command';

export const buildStageCommands = ({ concepts, litStages, labels, partsOf, onToggle, onClear }: BuildStageCommandsParams): PaletteItem[] => {
  const addresses = concepts.flatMap((concept) => {
    const stages = conceptStages(concept);
    return stages.length ? [...stages.map((stage) => stagePartAddress(concept.id, stage.id)), stagePartAddress(concept.id, null)] : [];
  });
  const lit = partsOf([...litStages]);
  const clear: PaletteItem[] = lit.length
    ? [{ id: 'command:clear-highlight', title: labels.clear, detail: lit.map((part) => part.name).join(', '), meta: String(lit.length), run: onClear }]
    : [];
  return [
    ...clear,
    ...partsOf(addresses).map((part) => ({
      id: `command:highlight:${part.address}`,
      title: `${labels.highlight}: ${part.name}`,
      detail: part.conceptName,
      meta: litStages.includes(part.address) ? labels.lit : COMMAND_META,
      run: () => onToggle(part.address),
    })),
  ];
};
