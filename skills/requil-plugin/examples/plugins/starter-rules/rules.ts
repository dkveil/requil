import type { Finding, Rule } from '@core/model';

const isMissingPurpose = (data: Record<string, unknown>) => !data.purpose;

export const rules: Rule[] = [
  {
    id: 'screen-purpose',
    check: ({ bundle }) =>
      (bundle.entities.screen ?? [])
        .filter((entity) => isMissingPurpose(entity.data))
        .map((entity): Finding => ({ level: 'warning', code: 'screen-purpose', message: 'screen without a "Purpose" section.', file: entity.file, kind: 'screen', id: entity.id })),
  },
];

export const importers = [];
