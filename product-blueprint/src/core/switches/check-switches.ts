import type { Bundle, Finding } from '@core/model';

import { loadSwitchesConfig } from './load-switches-config';
import { requiresCycleFindings } from './requires-cycles';
import { createSwitchContext } from './switch-context';

export const checkSwitches = (bundle: Bundle): Finding[] => {
  const { config, findings } = loadSwitchesConfig(bundle);
  if (!config) return findings;
  return [...findings, ...requiresCycleFindings(createSwitchContext(bundle, config))];
};
