import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { EntityPatch } from '@core/model';
import { parseEntityFile } from '@core/format';
import { loadProject, patchEntity } from '@server/project-fs';
import { buildEntityPatch, createDraft } from '../../src/features/entity-editor/model/editor-draft';
import { buildEditorFields } from '../../src/features/entity-editor/model/editor-fields';
import { editSession, openEditorSession, rebaseEditorSession } from '../../src/features/entity-editor/model/editor-sync';

const PROJECT_ID = 'product-model';
const KIND = 'decision';
const ENTITY_ID = 'd-integracja-obr';
const STATE_KEY = 'state';
const COMMENT_LINE = '# komentarz agenta nad podsumowaniem';
const INLINE_COMMENT = 'stage: E0 # etap startowy';
const FREE_NOTE = 'Wolna notatka agenta przed sekcjami.';
const CUSTOM_SECTION = '## Uwagi własne\n\n- punkt spoza definicji rodzaju';
const NEW_SUMMARY = 'Podsumowanie zmienione z formularza.';
const NEW_NOTES = ['Pierwszy punkt po edycji.', 'Drugi punkt po edycji.'];
const STAGE_KIND = 'stage';
const STAGE_ID = 'E1';
const NUMBER_IN_TEXT_FIELD = 2024;
const BLOCK_TEXT = 'Linia pierwsza\nLinia druga\n';
const NEW_DONE = ['Kryterium z formularza.'];
const MY_SUMMARY = 'Podsumowanie wpisane w formularzu.';
const AGENT_NAME = 'Nazwa zmieniona przez agenta';
const AGENT_SUMMARY = 'Podsumowanie zmienione przez agenta.';

type Check = { label: string; ok: boolean };

const decorate = (text: string) =>
  text
    .replace(/^summary:/m, `${COMMENT_LINE}\nsummary:`)
    .replace(/^stage: E0$/m, INLINE_COMMENT)
    .replace(/\n---\n\n## Notatki/, `\n---\n\n${FREE_NOTE}\n\n${CUSTOM_SECTION}\n\n## Notatki`);

const editorPatch = (projectDir: string, edit: (draft: Record<string, string | boolean>) => void): EntityPatch => {
  const bundle = loadProject(projectDir);
  const kind = bundle.kinds[KIND];
  const entity = bundle.entities[KIND]?.find((item) => item.id === ENTITY_ID);
  if (!kind || !entity) throw new Error(`editor-test: brak ${KIND}/${ENTITY_ID}`);
  const fields = buildEditorFields({ bundle, kind, stateKey: STATE_KEY, optionLabel: (_kind, id) => id });
  const initial = createDraft(fields, entity.data);
  const draft = { ...initial };
  edit(draft);
  const built = buildEntityPatch({ fields, data: entity.data, initial, draft });
  if (Object.keys(built.errors).length) throw new Error(`editor-test: błędy formularza ${JSON.stringify(built.errors)}`);
  return built.patch;
};

const sendPatch = async (url: string, patch: EntityPatch) => {
  const response = await fetch(`${url}/api/projects/${PROJECT_ID}/entities/${KIND}/${ENTITY_ID}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!response.ok) throw new Error(`editor-test: PATCH HTTP ${response.status} ${await response.text()}`);
};

const loadEditable = (projectDir: string, kindId: string, id: string) => {
  const bundle = loadProject(projectDir);
  const kind = bundle.kinds[kindId];
  const entity = bundle.entities[kindId]?.find((item) => item.id === id);
  if (!kind || !entity) throw new Error(`editor-test: brak ${kindId}/${id}`);
  return { fields: buildEditorFields({ bundle, kind, stateKey: STATE_KEY, optionLabel: (_kind, entityId) => entityId }), data: entity.data };
};

const untouchedFieldsChecks = (projectDir: string): Check[] => {
  const { fields, data: loaded } = loadEditable(projectDir, STAGE_KIND, STAGE_ID);
  const data = { ...loaded, name: NUMBER_IN_TEXT_FIELD, goal: BLOCK_TEXT };
  const initial = createDraft(fields, data);
  const draft = { ...initial, done: NEW_DONE.join('\n') };
  const built = buildEntityPatch({ fields, data, initial, draft });
  const unchanged = buildEntityPatch({ fields, data, initial, draft: initial });
  return [
    { label: 'nietknięte pola: patch tylko dla zmienionego pola', ok: JSON.stringify(built.patch) === JSON.stringify({ set: { done: NEW_DONE } }) },
    { label: 'nietknięte pola: liczba w polu tekstowym nie staje się tekstem', ok: !('name' in (built.patch.set ?? {})) },
    { label: 'nietknięte pola: blok tekstu nie jest przycinany', ok: !('goal' in (built.patch.set ?? {})) && !built.patch.unset },
    { label: 'nietknięte pola: formularz bez zmian daje pusty patch', ok: unchanged.isEmpty },
  ];
};

const diskChangeChecks = async (projectDir: string, url: string, file: string): Promise<Check[]> => {
  const opened = loadEditable(projectDir, KIND, ENTITY_ID);
  const session = editSession(openEditorSession(opened.fields, opened.data), 'summary', MY_SUMMARY);
  patchEntity(projectDir, KIND, ENTITY_ID, { set: { name: AGENT_NAME, summary: AGENT_SUMMARY } });
  const changed = loadEditable(projectDir, KIND, ENTITY_ID);
  const rebased = rebaseEditorSession(session, changed.fields, changed.data);
  const built = buildEntityPatch({ fields: changed.fields, data: changed.data, initial: rebased.initial, draft: rebased.draft });
  await sendPatch(url, built.patch);
  const saved = readFileSync(file, 'utf8');
  return [
    { label: 'zmiana na dysku: formularz to zauważa', ok: rebased.isChangedOnDisk },
    { label: 'zmiana na dysku: nietknięte pole odświeżone', ok: rebased.draft.name === AGENT_NAME },
    { label: 'zmiana na dysku: dotknięte pole zostaje', ok: rebased.draft.summary === MY_SUMMARY },
    { label: 'zmiana na dysku: ostrzeżenie przy dotkniętym polu', ok: rebased.conflicts.summary === AGENT_SUMMARY && Object.keys(rebased.conflicts).join(',') === 'summary' },
    { label: 'zmiana na dysku: patch tylko dla dotkniętego pola', ok: JSON.stringify(built.patch) === JSON.stringify({ set: { summary: MY_SUMMARY } }) },
    { label: 'zmiana na dysku: zapis nie cofa zmiany agenta', ok: saved.includes(`name: ${AGENT_NAME}`) && saved.includes(MY_SUMMARY) },
  ];
};

const changedKeys = (before: Record<string, unknown>, after: Record<string, unknown>) =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]));

const preserved = (text: string): Check[] => [
  { label: 'komentarz YAML w osobnej linii', ok: text.includes(COMMENT_LINE) },
  { label: 'komentarz YAML w linii', ok: text.includes(INLINE_COMMENT) },
  { label: 'wolna notatka przed sekcjami', ok: text.includes(FREE_NOTE) },
  { label: 'sekcja spoza definicji', ok: text.includes(CUSTOM_SECTION) },
];

const diffLines = (before: string, after: string) => {
  const left = before.split('\n');
  const right = after.split('\n');
  return right.filter((line, index) => line !== left[index]).length + Math.abs(left.length - right.length);
};

export const main = async ([registry, url]: string[]) => {
  if (!registry || !url) throw new Error('Użycie: editor-test <registry.yaml> <url serwera>');
  const projectDir = join(dirname(registry), PROJECT_ID);
  const file = join(projectDir, 'entities', KIND, `${ENTITY_ID}.md`);
  const original = decorate(readFileSync(file, 'utf8'));
  writeFileSync(file, original, 'utf8');
  const kindDef = loadProject(projectDir).kinds[KIND];
  if (!kindDef) throw new Error('editor-test: brak rodzaju');
  const before = parseEntityFile(original, kindDef);

  const summaryPatch = editorPatch(projectDir, (draft) => {
    draft.summary = NEW_SUMMARY;
  });
  await sendPatch(url, summaryPatch);
  const afterHttp = readFileSync(file, 'utf8');
  const parsedHttp = parseEntityFile(afterHttp, kindDef);

  const notesPatch = editorPatch(projectDir, (draft) => {
    draft.notes = NEW_NOTES.join('\n');
  });
  patchEntity(projectDir, KIND, ENTITY_ID, notesPatch);
  const afterDirect = readFileSync(file, 'utf8');
  const parsedDirect = parseEntityFile(afterDirect, kindDef);

  const checks: Check[] = [
    { label: 'formularz zbudował patch tylko dla summary', ok: JSON.stringify(summaryPatch) === JSON.stringify({ set: { summary: NEW_SUMMARY } }) },
    { label: 'PATCH przez serwer: zmieniło się tylko summary', ok: changedKeys(before.data, parsedHttp.data).join(',') === 'summary' },
    { label: 'PATCH przez serwer: zmieniona dokładnie jedna linia pliku', ok: diffLines(original, afterHttp) === 1 },
    { label: 'PATCH przez serwer: kolejność kluczy bez zmian', ok: Object.keys(before.data).join(',') === Object.keys(parsedHttp.data).join(',') },
    ...preserved(afterHttp).map((check) => ({ ...check, label: `PATCH przez serwer: ${check.label}` })),
    { label: 'formularz zbudował patch tylko dla sekcji notes', ok: JSON.stringify(notesPatch) === JSON.stringify({ set: { notes: NEW_NOTES } }) },
    { label: 'patchEntity: zmieniła się tylko sekcja notes', ok: changedKeys(parsedHttp.data, parsedDirect.data).join(',') === 'notes' },
    { label: 'patchEntity: nowa treść sekcji', ok: afterDirect.includes(`## Notatki\n\n- ${NEW_NOTES[0]}\n- ${NEW_NOTES[1]}`) },
    ...preserved(afterDirect).map((check) => ({ ...check, label: `patchEntity: ${check.label}` })),
    ...untouchedFieldsChecks(projectDir),
    ...(await diskChangeChecks(projectDir, url, file)),
  ];
  for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'BŁĄD'} ${check.label}`);
  const failed = checks.filter((check) => !check.ok).length;
  console.log(`Wynik: ${checks.length - failed}/${checks.length} sprawdzeń.`);
  if (failed) console.log(`--- plik po edycji ---\n${afterDirect}`);
  return failed ? 1 : 0;
};
