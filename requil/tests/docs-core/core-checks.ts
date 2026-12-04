import { writeFileSync } from 'node:fs';

import { buildBundle } from '@core/bundle';
import { buildConceptBrief } from '@core/concepts';
import { parseEntityFile, patchEntityFile, serializeEntityFile } from '@core/format';
import { buildProjectIndex, indexFindings, parseWikilinks, resolveIndexLink } from '@core/index';
import { checkProject } from '@core/views';

import { FIXTURE_FILES, NOTE_BODY, NOTE_FILE_TEXT } from './fixture-project.mjs';

type Check = { label: string; ok: boolean; detail?: string };

const files = FIXTURE_FILES as Record<string, string>;

const withFiles = (extra: Record<string, string>) => buildBundle({ ...files, ...extra }, '');

const hasEdge = (index: ReturnType<typeof buildProjectIndex>, from: string, rel: string, to: string) =>
  index.edges.some((edge) => edge.from === from && edge.rel === rel && edge.to === to);

const linkChecks = (): Check[] => {
  const links = parseWikilinks('See [[@feature/reminders]], [[@concept/lending|Lending]] and [[@stage/lending/fines]].');
  const index = buildProjectIndex(buildBundle(files, ''));
  const feature = resolveIndexLink(index, '@feature/reminders');
  const stage = resolveIndexLink(index, '@stage/lending/fines');
  return [
    { label: 'parse: the three new link forms with an optional label', ok: links.map((link) => `${link.target}|${link.label ?? ''}`).join(',') === '@feature/reminders|,@concept/lending|Lending,@stage/lending/fines|', detail: JSON.stringify(links) },
    { label: 'resolve: @feature/<id> is the switch entity address', ok: feature.status === 'found' && feature.address === 'feature/reminders', detail: JSON.stringify(feature) },
    { label: 'resolve: @stage/<concept>/<stage> is a stage node', ok: stage.status === 'found' && stage.address === '@stage/lending/fines', detail: JSON.stringify(stage) },
    { label: 'resolve: an unknown concept is broken', ok: resolveIndexLink(index, '@concept/nope').status === 'broken' },
  ];
};

const indexChecks = (): Check[] => {
  const index = buildProjectIndex(buildBundle(files, ''));
  const addresses = index.entities.map((entity) => entity.address);
  const edges = [
    ['@concept/lending', 'child', '@stage/lending/first-loans'],
    ['@concept/lending', 'ref', 'feature/fines'],
    ['@stage/lending/fines', 'ref', 'feature/fines'],
    ['decision/reminder-channel', 'ref', 'feature/reminders'],
    ['decision/reminder-channel', 'ref', '@stage/lending/first-loans'],
    ['decision/reminder-channel', 'link', '@concept/lending'],
    ['note/loan-rules', 'link', '@stage/lending/fines'],
  ].filter(([from, rel, to]) => !hasEdge(index, from ?? '', rel ?? '', to ?? ''));
  return [
    { label: 'index: nodes for the concept and its stages', ok: ['@concept/lending', '@stage/lending/first-loans', '@stage/lending/fines'].every((address) => addresses.includes(address)), detail: addresses.join(',') },
    { label: 'index: edges for concept features, stages, refs and links', ok: !edges.length, detail: JSON.stringify(edges) },
    { label: 'index: stages sit under their concept in the tree', ok: index.treeByAddress.get('@stage/lending/fines')?.ancestors.join(',') === '@concept/lending' },
    { label: 'index: no summary findings on concepts and stages', ok: !indexFindings(buildBundle(files, '')).length, detail: JSON.stringify(indexFindings(buildBundle(files, ''))) },
  ];
};

const BROKEN_DECISION = [
  '---',
  'id: broken',
  'title: Broken links on purpose',
  'status: open',
  'features: [nope]',
  'concept: nope',
  'stage: lending/nope',
  'context:',
  '---',
  '',
  '## Context',
  '',
  'Points to [[@feature/nope]], [[@concept/nope]] and [[@stage/lending/nope]].',
  '',
].join('\n');

const findingChecks = (): Check[] => {
  const bundle = withFiles({ 'entities/decision/broken.md': BROKEN_DECISION, 'entities/decision/_order.yaml': '- reminder-channel\n- search-scope\n- broken\n' });
  const lint = checkProject(bundle).filter((finding) => finding.code === 'ref-missing');
  const links = indexFindings(bundle).filter((finding) => finding.code === 'link-missing');
  const clean = checkProject(buildBundle(files, ''));
  const both = withFiles({ 'kinds/note.yaml': `${files['kinds/note.yaml']}sections:\n  - { field: content, heading: Content, type: text }\n` });
  return [
    { label: 'check: refs to a missing feature, concept and stage are ref-missing', ok: lint.length === 3, detail: JSON.stringify(lint.map((finding) => finding.message)) },
    { label: 'check: broken @feature, @concept and @stage wikilinks are link-missing', ok: links.length === 3, detail: JSON.stringify(links.map((finding) => finding.message)) },
    { label: 'check: refs to existing features, concepts and stages are valid', ok: !clean.length, detail: JSON.stringify(clean) },
    { label: 'check: a kind with body and sections is an error', ok: checkProject(both).some((finding) => finding.code === 'kind-body-sections') },
  ];
};

const briefChecks = (): Check[] => {
  const bundle = buildBundle(files, '');
  const concept = bundle.concepts[0];
  if (!concept) return [{ label: 'brief: the fixture has a concept', ok: false }];
  const brief = buildConceptBrief({ bundle, files, concept, featureIds: concept.features });
  return [
    { label: 'brief: Related documents lists entities that link to the concept, stages or features', ok: brief.includes('## Related documents (2)') && brief.includes('`decision/reminder-channel`: Reminder channel') && brief.includes('`note/loan-rules`'), detail: brief.slice(brief.indexOf('## Related')) },
    { label: 'brief: Related documents skips concepts, stages and features themselves', ok: !brief.slice(brief.indexOf('## Related')).includes('`feature/'), detail: brief.slice(brief.indexOf('## Related')) },
  ];
};

const bodyChecks = (): Check[] => {
  const bundle = buildBundle(files, '');
  const kind = bundle.kinds.note;
  if (!kind) return [{ label: 'body: the note kind loads with body', ok: false }];
  const parsed = parseEntityFile(NOTE_FILE_TEXT, kind);
  const written = serializeEntityFile(parsed.data, kind, parsed.notes);
  const patched = patchEntityFile(NOTE_FILE_TEXT, kind, { set: { content: 'New body\n\n- one\n- two' } });
  const retitled = patchEntityFile(NOTE_FILE_TEXT, kind, { set: { title: 'Loan rules v2' } });
  return [
    { label: 'body: kind.body is read from the kind file', ok: kind.body === 'content' },
    { label: 'body: the whole Markdown body is the field', ok: parsed.data.content === NOTE_BODY && !parsed.notes, detail: JSON.stringify(parsed.data.content).slice(0, 120) },
    { label: 'body: parse then serialize is byte identical', ok: written === NOTE_FILE_TEXT, detail: JSON.stringify(written.slice(0, 160)) },
    { label: 'body: patching the body field rewrites only the body', ok: patched === '---\nid: loan-rules\ntitle: Loan rules\ntags:\n  - lending\n  - rules\n---\n\nNew body\n\n- one\n- two\n', detail: JSON.stringify(patched) },
    { label: 'body: patching another field keeps the body', ok: retitled.includes('title: Loan rules v2') && retitled.endsWith(`\n\n${NOTE_BODY}\n`), detail: JSON.stringify(retitled.slice(0, 120)) },
  ];
};

export const main = async (args: string[]) => {
  const [resultFile] = args;
  const checks = [...linkChecks(), ...indexChecks(), ...findingChecks(), ...briefChecks(), ...bodyChecks()];
  if (resultFile) writeFileSync(resultFile, JSON.stringify(checks));
  return 0;
};
