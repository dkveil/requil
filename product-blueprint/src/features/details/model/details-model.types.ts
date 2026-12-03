import type { ProjectIndex } from '@core/index';
import type { Bundle } from '@core/model';
import type { SwitchEngine, SwitchState } from '@core/switches';

import type { CloseConfig, DetailsConfig } from '@core/views';

export type DetailsContext = {
  bundle: Bundle;
  engine: SwitchEngine;
  switchState: SwitchState;
  config: DetailsConfig;
  index?: ProjectIndex | null;
};

export type DetailsGo = { attribute: string; value: string; kind: string; id: string; view?: string };

export type DetailsLink = { text: string; label?: string; className: string; details?: string; go?: DetailsGo };

export type DetailsListItem =
  | { type: 'text'; text: string }
  | { type: 'pair'; bold: string; text: string }
  | { type: 'link'; link: DetailsLink }
  | { type: 'muted'; text: string; label: string };

export type RelationsItem = { text: string; path: string; link: DetailsLink | null };

export type RelationsGroupModel = { rel: string; kind: string; heading: string; relLabel: string; total: number; items: RelationsItem[]; more: string };

export type RelationsSection = { title: string; isWeak: boolean; groups: RelationsGroupModel[] };

export type DetailsBlock =
  | { type: 'heading'; text: string; link?: DetailsLink }
  | { type: 'paragraph'; tag: 'p' | 'div'; className?: string; text: string }
  | { type: 'list'; className?: string; items: DetailsListItem[] }
  | { type: 'card'; className?: string; blocks: DetailsBlock[] }
  | { type: 'links'; links: DetailsLink[] }
  | { type: 'relations'; title: string; sections: RelationsSection[] };

export type DetailsModel = {
  title: string;
  subtitle: string;
  close: CloseConfig;
  blocks: DetailsBlock[];
};
