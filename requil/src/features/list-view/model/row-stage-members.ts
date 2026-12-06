import { createMemberReader, type StageHighlight } from '@core/concepts';
import type { Bundle } from '@core/model';
import type { ListRow } from './list-rows';

export type StageMark = { 'data-bp-stage-lit'?: ''; 'data-bp-stage-dim'?: '' };

const itemOrigins = (row: ListRow) => Object.values(row.lists).flatMap((items) => items.flatMap((item) => [item.by, item.removedBy]));

export const rowStageMembers = (bundle: Bundle, rows: ListRow[], highlight: StageHighlight, colorOf: (conceptId: string) => string): ReadonlyMap<string, string> => {
  const memberOf = createMemberReader(bundle, highlight);
  return new Map(
    rows.flatMap((row): [string, string][] => {
      const conceptId = memberOf({ data: row.data, features: [row.addedBy, ...itemOrigins(row)] });
      return conceptId ? [[row.key, colorOf(conceptId)]] : [];
    }),
  );
};

export const stageMarkOf = (members: ReadonlyMap<string, string> | null, key: string): StageMark => {
  if (!members) return {};
  return members.has(key) ? { 'data-bp-stage-lit': '' } : { 'data-bp-stage-dim': '' };
};
