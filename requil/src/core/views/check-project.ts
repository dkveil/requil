import { DETAILS_FILE, VIEWS_DIR } from '@core/bundle';
import { checkBundle } from '@core/lint';
import type { Bundle, Finding, ViewDef } from '@core/model';
import { checkConcepts } from '@core/concepts';
import { checkSwitches } from '@core/switches';

import { detailsConfigIssues } from './read-details-config';
import { getViewConfigCheck } from './view-config-checks';

export type CheckProjectOptions = { reportUnknownViewTypes?: boolean };

const viewFile = (view: ViewDef) => `${VIEWS_DIR}/${view.id}.yaml`;

const viewFindings = (bundle: Bundle, reportUnknownTypes: boolean): Finding[] =>
  bundle.views.flatMap((view): Finding[] => {
    const check = getViewConfigCheck(view.type);
    if (!check) {
      if (!reportUnknownTypes || bundle.project.plugins?.length) return [];
      return [{ level: 'error', code: 'view-type-unknown', file: viewFile(view), message: `Unknown view type “${view.type}”.` }];
    }
    const error = check(view, bundle);
    return error ? [{ level: 'error', code: 'view-config', file: viewFile(view), message: error }] : [];
  });

const detailsFindings = (bundle: Bundle): Finding[] =>
  detailsConfigIssues(bundle).map((message) => ({ level: 'error', code: 'details-config', file: DETAILS_FILE, message }));

export const checkProject = (bundle: Bundle, { reportUnknownViewTypes = true }: CheckProjectOptions = {}): Finding[] => [
  ...checkBundle(bundle),
  ...checkSwitches(bundle),
  ...checkConcepts(bundle),
  ...detailsFindings(bundle),
  ...viewFindings(bundle, reportUnknownViewTypes),
];
