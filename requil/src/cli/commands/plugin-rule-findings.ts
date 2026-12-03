import type { Bundle, Finding, Rule } from '@core/model';
import { FindingSchema } from '@core/schema';
import { z } from '@shared/lib/zod-setup';

const RuleFindingsSchema = z.array(FindingSchema);

const ruleError = (pluginPath: string, rule: Rule, code: string, message: string): Finding => ({ level: 'error', code, file: pluginPath, message: `rule “${rule.id}”: ${message}` });

export const runPluginRule = (bundle: Bundle, pluginPath: string, rule: Rule): Finding[] => {
  let output: unknown;
  try {
    output = rule.check({ bundle });
  } catch (error) {
    return [ruleError(pluginPath, rule, 'plugin-rule-error', `exception: ${error instanceof Error ? error.message : String(error)}`)];
  }
  const parsed = RuleFindingsSchema.safeParse(output);
  if (parsed.success) return parsed.data;
  return [ruleError(pluginPath, rule, 'plugin-rule-invalid', `returned findings that do not match the schema { level: error | warning, code, message, file?, kind?, id?, path? }: ${parsed.error.issues[0]?.message ?? ''}`)];
};
