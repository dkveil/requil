import { countLabel } from '@core/data';

type YamlError = { message: string };

export const yamlErrorMessage = (errors: YamlError[]) => {
  const [first] = errors;
  if (!first) return null;
  const more = errors.length > 1 ? ` (and ${countLabel(errors.length - 1, 'more error')} in this file)` : '';
  return `YAML error: ${first.message}${more}`;
};
