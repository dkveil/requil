import { mergeDetails, mergeProjectConfig } from '@core/packs';
import type { Check } from './pack-fixtures';

const PACK = { id: 'sample-pack', version: '1.2.0' };

export const checkMergeHelpers = (): Check[] => {
  const withoutViews = mergeProjectConfig('id: a\nname: A\n', { views: ['new'], existingViews: ['old'], plugins: [], packs: [PACK] });
  const reinstalled = mergeProjectConfig('id: a\nname: A\npacks:\n  - id: sample-pack\n    version: 1.0.0\n', { views: [], existingViews: [], plugins: [], packs: [PACK] });
  const fresh = mergeDetails(null, 'kinds:\n  note: { title: "{name}" }\n  other: { title: "{id}" }\n', ['note']);
  return [
    { label: 'mergeProjectConfig: a project without views lists the existing ones first', ok: withoutViews.includes('views: [old, new]'), detail: withoutViews },
    { label: 'mergeProjectConfig: a reinstall updates the version in place', ok: reinstalled.includes('version: 1.2.0') && !reinstalled.includes('1.0.0') && reinstalled.split('sample-pack').length === 2, detail: reinstalled },
    { label: 'mergeDetails: a new file holds only the requested kinds', ok: fresh.kinds.join(',') === 'note' && fresh.text.startsWith('kinds:') && !fresh.text.includes('other'), detail: fresh.text },
  ];
};
