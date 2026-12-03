import { SWITCHES_FILE } from '@core/bundle';
import type { Bundle, Finding } from '@core/model';

import { type SwitchesConfig, SwitchesConfigSchema } from './switches-config.schema';

export type LoadedSwitchesConfig = { config: SwitchesConfig | null; findings: Finding[] };

export const loadSwitchesConfig = (bundle: Bundle): LoadedSwitchesConfig => {
  if (bundle.switchesConfig == null) return { config: null, findings: [] };
  const parsed = SwitchesConfigSchema.safeParse(bundle.switchesConfig);
  if (!parsed.success) {
    return {
      config: null,
      findings: parsed.error.issues.map((issue) => ({
        level: 'error',
        code: 'switches-config',
        message: issue.message,
        file: SWITCHES_FILE,
        path: issue.path.map(String).join('.'),
      })),
    };
  }
  return { config: parsed.data, findings: [] };
};
