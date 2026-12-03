import type { Bundle, Finding } from '@core/model';
import { collectPluginRules } from './plugin-lookup';
import type { LoadedPlugin } from './load-plugins';

export const runPluginRules = (plugins: LoadedPlugin[], bundle: Bundle): Finding[] =>
  collectPluginRules(plugins).flatMap((rule): Finding[] => {
    try {
      return rule.check({ bundle });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return [{ level: 'error', code: 'plugin-rule', message: `Rule “${rule.id}”: ${message}` }];
    }
  });
