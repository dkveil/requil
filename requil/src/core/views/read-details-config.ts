import type { Bundle } from '@core/model';

import { type DetailsConfig, DetailsConfigSchema } from './details-config.schema';

const configCache = new WeakMap<Bundle, DetailsConfig>();

const parseDetailsConfig = (raw: unknown): DetailsConfig => {
  const parsed = DetailsConfigSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : DetailsConfigSchema.parse({});
};

export const readDetailsConfig = (bundle: Bundle): DetailsConfig => {
  const cached = configCache.get(bundle);
  if (cached) return cached;
  const config = parseDetailsConfig(bundle.detailsConfig);
  configCache.set(bundle, config);
  return config;
};

export const detailsConfigIssues = (bundle: Bundle): string[] => {
  const parsed = DetailsConfigSchema.safeParse(bundle.detailsConfig ?? {});
  return parsed.success ? [] : parsed.error.issues.map((issue) => `${issue.path.map(String).join('.')}: ${issue.message}`);
};
