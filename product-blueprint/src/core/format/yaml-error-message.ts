type YamlError = { message: string };

export const yamlErrorMessage = (errors: YamlError[]) => {
  const [first] = errors;
  if (!first) return null;
  const more = errors.length > 1 ? ` (i ${errors.length - 1} kolejnych błędów w tym pliku)` : '';
  return `Błąd YAML: ${first.message}${more}`;
};
