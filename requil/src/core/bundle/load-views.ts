import type { Finding, ProjectFiles, ViewDef } from '@core/model';
import { ViewDefSchema } from '@core/schema';
import { baseName, viewHtmlPath, VIEWS_DIR, yamlFilesIn } from './bundle-paths';
import { readYaml, zodFindings } from './read-yaml';

export type LoadedViews = { views: ViewDef[]; findings: Finding[] };

export const loadViews = (files: ProjectFiles, order: string[]): LoadedViews => {
  const findings: Finding[] = [];
  const views: ViewDef[] = [];
  for (const file of yamlFilesIn(Object.keys(files), VIEWS_DIR)) {
    const read = readYaml(files[file] ?? '', file);
    findings.push(...read.findings);
    if (read.findings.length) continue;
    const parsed = ViewDefSchema.safeParse(read.value);
    if (!parsed.success) {
      findings.push(...zodFindings(file, parsed.error.issues, 'view-invalid'));
      continue;
    }
    if (parsed.data.id !== baseName(file)) {
      findings.push({ level: 'warning', code: 'view-id-mismatch', message: `id widoku „${parsed.data.id}” nie zgadza się z nazwą pliku.`, file });
    }
    const html = files[typeof parsed.data.file === 'string' ? parsed.data.file : viewHtmlPath(parsed.data.id)];
    views.push(html == null ? parsed.data : { ...parsed.data, html });
  }
  for (const id of order) {
    if (!views.some((view) => view.id === id)) findings.push({ level: 'warning', code: 'view-missing', message: `project.yaml wymienia widok „${id}”, którego nie ma w views/.` });
  }
  const position = (view: ViewDef) => {
    const index = order.indexOf(view.id);
    return index < 0 ? Number.POSITIVE_INFINITY : index;
  };
  views.sort((left, right) => position(left) - position(right) || left.id.localeCompare(right.id));
  return { views, findings };
};
