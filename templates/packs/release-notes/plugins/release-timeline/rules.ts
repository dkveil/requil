import type { Finding, Rule } from '@core/model';

const RELEASE_KIND = 'release';

export const rules: Rule[] = [
  {
    id: 'release-date',
    check: ({ bundle }) =>
      (bundle.entities[RELEASE_KIND] ?? [])
        .filter((entity) => !entity.data.date)
        .map((entity): Finding => ({ level: 'warning', code: 'release-date-missing', message: 'release without a date.', file: entity.file, kind: RELEASE_KIND, id: entity.id })),
  },
];
