import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildBundle } from '@core/bundle';
import { buildConceptBrief, findStage, loadConcepts } from '@core/concepts';
import { checkStagesView } from '@core/views';
import { loadProject, readProjectFiles, updateConcept } from '@server/project-fs';
import { type Check, withSample } from './sample-project';
import { PLAN_COMMENT, SPRINT_COMMENT, STAGED_FILES } from './staged-sample';

const NOTES = 'Why first:\n\n- loans need search\n- **reminders** later';

const checkNotesWrite = () =>
  withSample((dir): Check[] => {
    const stages = loadProject(dir).concepts.find((concept) => concept.id === 'library')?.stages ?? [];
    const withNotes = stages.map((stage) => (stage.id === 'basics' ? { ...stage, notes: NOTES } : stage));
    const saved = updateConcept(dir, loadProject(dir), 'library', { stages: withNotes });
    const text = readFileSync(join(dir, 'concepts', 'library.yaml'), 'utf8');
    const loaded = loadProject(dir).concepts.find((concept) => concept.id === 'library');
    const basics = loaded ? findStage(loaded, 'basics') : null;
    const kept = updateConcept(dir, loadProject(dir), 'library', { stages: loaded?.stages ?? [] });
    const again = readFileSync(join(dir, 'concepts', 'library.yaml'), 'utf8');
    const bundle = loadProject(dir);
    const concept = bundle.concepts.find((item) => item.id === 'library');
    const brief = concept ? buildConceptBrief({ bundle, files: readProjectFiles(dir), concept, featureIds: [], stage: findStage(concept, 'basics') }) : '';
    const order = ['    summary:', '    notes: |', '    features:'].map((line) => text.indexOf(line));
    return [
      {
        label: 'stage notes: written as a literal block between summary and features, comments kept',
        ok: saved.error == null && text.includes(PLAN_COMMENT) && text.includes(SPRINT_COMMENT) && order.every((position, index) => position > 0 && (index === 0 || position > (order[index - 1] ?? 0))),
        detail: text,
      },
      { label: 'stage notes: read back unchanged and kept by a later stages write', ok: basics?.notes === NOTES && kept.error == null && again === text, detail: JSON.stringify(basics) },
      { label: 'stage notes: the stage brief carries them', ok: brief.includes(`## Stage notes\n\n${NOTES}`), detail: brief.slice(0, 400) },
    ];
  }, STAGED_FILES);

const checkNotesType = (): Check[] => {
  const loaded = loadConcepts({ 'concepts/x.yaml': 'id: x\nname: X\nstages:\n  - id: one\n    name: One\n    notes: [a, b]\n' });
  return [{ label: 'stage notes: a value that is not text is concept-invalid', ok: loaded.findings.some((finding) => finding.code === 'concept-invalid') }];
};

const checkViewConfig = (): Check[] => {
  const bundle = buildBundle(STAGED_FILES, '');
  const ok = checkStagesView({ id: 'stages', name: 'Stages', type: 'stages' }, bundle);
  const unknown = checkStagesView({ id: 'stages', name: 'Stages', type: 'stages', concepts: ['ghost'] }, bundle);
  const wrong = checkStagesView({ id: 'stages', name: 'Stages', type: 'stages', concepts: 'library' }, bundle);
  return [{ label: 'stages view: zero configuration passes, unknown or malformed concepts do not', ok: ok == null && !!unknown?.includes('ghost') && wrong != null, detail: JSON.stringify({ ok, unknown, wrong }) }];
};

export const stageNotesChecks = async (): Promise<Check[]> => [...(await checkNotesWrite()), ...checkNotesType(), ...checkViewConfig()];
