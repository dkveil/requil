import { buildBundle } from '@core/bundle';
import { buildConceptBrief, checkConcepts, loadConcepts, maskSwitchState } from '@core/concepts';
import { createSwitchEngine } from '@core/switches';
import { checkProject } from '@core/views';
import { loadProject, readProjectFiles } from '@server/project-fs';
import { type Check, LOANS_MARKER, REMINDERS_MARKER, SAMPLE_FILES, withSample } from './sample-project';

const ALL_ON = { search: true, loans: true, reminders: true, export: true, 'theme-light': true, 'theme-dark': false };

const checkLoading = (): Check[] => {
  const loaded = loadConcepts(SAMPLE_FILES);
  const mismatched = loadConcepts({ 'concepts/first.yaml': 'id: second\nname: Second\n' });
  const bundle = buildBundle(SAMPLE_FILES, '');
  return [
    { label: 'loadConcepts: order key decides the order', ok: loaded.concepts.map((concept) => concept.id).join(',') === 'lending,core' && !loaded.findings.length },
    { label: 'loadConcepts: id different from the file name is a warning', ok: mismatched.findings.some((finding) => finding.code === 'concept-id-mismatch' && finding.level === 'warning') },
    { label: 'sample project: checkProject has no findings', ok: !checkProject(bundle).length, detail: JSON.stringify(checkProject(bundle)) },
  ];
};

const checkLint = (): Check[] => {
  const files = { ...SAMPLE_FILES, 'concepts/lending.yaml': 'id: lending\nname: Lending\nfeatures: [loans, ghost, search]\n' };
  const findings = checkConcepts(buildBundle(files, ''));
  const unknown = findings.filter((finding) => finding.code === 'concept-feature-unknown');
  const shared = findings.filter((finding) => finding.code === 'concept-feature-shared');
  return [
    { label: 'checkConcepts: unknown feature is an error', ok: unknown.length === 1 && unknown[0]?.level === 'error', detail: JSON.stringify(findings) },
    { label: 'checkConcepts: shared feature is a warning', ok: shared.length === 1 && shared[0]?.level === 'warning', detail: JSON.stringify(findings) },
  ];
};

const checkMask = (): Check[] => {
  const bundle = buildBundle(SAMPLE_FILES, '');
  const engine = createSwitchEngine(bundle);
  const state = engine.restore({ switches: ALL_ON });
  const masked = maskSwitchState(engine, state, bundle.concepts, ['core']);
  const untouched = maskSwitchState(engine, state, bundle.concepts, []);
  return [
    { label: 'maskSwitchState: features of a hidden concept are off', ok: !masked.values.search && !masked.values.export, detail: JSON.stringify(masked.values) },
    { label: 'maskSwitchState: features of other concepts that require them go off too', ok: !masked.values.loans && !masked.values.reminders, detail: JSON.stringify(masked.values) },
    { label: 'maskSwitchState: choice options are left alone', ok: masked.values['theme-light'] === true && masked.values['theme-dark'] === false, detail: JSON.stringify(masked.values) },
    { label: 'maskSwitchState: the saved ticks are not changed', ok: state.values.search === true && state.values.loans === true },
    { label: 'maskSwitchState: nothing hidden returns the same object', ok: untouched === state },
  ];
};

const checkBrief = () =>
  withSample((dir): Check[] => {
    const bundle = loadProject(dir);
    const files = readProjectFiles(dir);
    const concept = bundle.concepts.find((candidate) => candidate.id === 'lending');
    if (!concept) return [{ label: 'buildConceptBrief: sample concept exists', ok: false }];
    const brief = buildConceptBrief({ bundle, files, concept, featureIds: ['loans'] });
    const whole = buildConceptBrief({ bundle, files, concept, featureIds: concept.features });
    const again = buildConceptBrief({ bundle, files, concept, featureIds: ['loans'] });
    const filesToRead = brief.slice(brief.indexOf('## Files to read'));
    return [
      { label: 'brief: head names the concept, status and project', ok: brief.startsWith('# Concept: Lending (lending)\n') && brief.includes('Status: draft. Project: Concept sample (concept-sample).') },
      { label: 'brief: scope counts the selection', ok: brief.includes('## Scope: 1 of 2 features selected') },
      { label: 'brief: selected feature file is inlined', ok: brief.includes(LOANS_MARKER) && brief.includes('### Loans (`feature/loans`)') },
      { label: 'brief: cost, requires and open questions lines', ok: brief.includes('- Cost: +1 column') && brief.includes('- Requires: `feature/search`') && brief.includes('- Open questions: 0'), detail: brief },
      { label: 'brief: impact group lists its lines with addresses', ok: brief.includes('- Database changes:\n  - New column book.due_date (`table/book`)'), detail: brief },
      { label: 'brief: unselected feature is listed, not inlined', ok: brief.includes('## Not selected (1)\n\n- Reminders (`feature/reminders`)') && !brief.includes(REMINDERS_MARKER) },
      { label: 'brief: files to read hold the feature and impact targets once', ok: filesToRead.includes('- `entities/feature/loans.md`') && filesToRead.split('`entities/table/book.md`').length === 2, detail: filesToRead },
      { label: 'brief: everything selected drops the not selected section', ok: !whole.includes('## Not selected') && whole.includes(REMINDERS_MARKER) },
      { label: 'brief: the same input gives the same text', ok: brief === again },
    ];
  });

export const coreChecks = async (): Promise<Check[]> => [...checkLoading(), ...checkLint(), ...checkMask(), ...(await checkBrief())];
