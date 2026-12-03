import type { Bundle, Finding } from '@core/model';

export type KnownPlugin = { ids: string[]; importerIds: string[] | null };

const PROJECT_FILE = 'project.yaml';

export const importerFindings = (bundle: Bundle, plugins: KnownPlugin[]): Finding[] =>
  (bundle.project.importers ?? []).flatMap((importer, index): Finding[] => {
    const where = `importers[${index}]`;
    const owner = plugins.find((plugin) => plugin.ids.includes(importer.plugin));
    if (!owner) {
      return [{ level: 'warning', code: 'importer-plugin-missing', file: PROJECT_FILE, message: `${where}: nie ma pluginu „${importer.plugin}” w plugins.` }];
    }
    if (!owner.importerIds || owner.importerIds.includes(importer.id)) return [];
    return [{ level: 'warning', code: 'importer-missing', file: PROJECT_FILE, message: `${where}: plugin „${importer.plugin}” nie ma importera „${importer.id}”.` }];
  });
