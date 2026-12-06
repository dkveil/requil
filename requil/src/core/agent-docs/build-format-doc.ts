import { featureKindsOf, urlFieldsOfBundle } from '@core/data';
import { compareText, type IndexSettings } from '@core/index';
import type { Bundle } from '@core/model';

import { kindFormatFile } from './build-kind-format';
import { code } from './markdown-table';

const sortedKinds = (bundle: Bundle) => Object.values(bundle.kinds).sort((left, right) => compareText(left.id, right.id));

const hasBodyKind = (bundle: Bundle) => Object.values(bundle.kinds).some((kind) => !!kind.body);

const hasTargets = (bundle: Bundle) => featureKindsOf(bundle).length > 0 || bundle.concepts.length > 0;

const fileRules = (bundle: Bundle) => [
  '## Entity file',
  [
    `- One entity is one file ${code('entities/<kind>/<id>.md')}: YAML frontmatter with the data, then the ${code('## Heading')} sections declared in the kind. The file name is the id (letters, digits, ${code('-')}, ${code('_')}, ${code('.')}).`,
    '- The order of frontmatter keys is the order of fields in the data and in the JSON export: do not reorder keys.',
    `- A key without a value (e.g. ${code('details:')}) marks the place of a field moved to a section. A ${code('list')} section holds ${code('- text')} items, a ${code('text')} section is a paragraph.`,
    '- Text before the first section and headings outside the kind are free notes: saving keeps them, they do not reach the data or the export.',
    ...(hasBodyKind(bundle) ? [`- A kind with ${code('body: <field>')} has no sections: the whole Markdown body after the frontmatter is that field.`] : []),
    `- Order of the entities of a kind: ${code('entities/<kind>/_order.yaml')} (append a new entity to the list).`,
  ].join('\n'),
];

const evidenceLine = (bundle: Bundle) => {
  const repos = bundle.project.repos ?? [];
  if (!repos.length) return `- ${code('evidence')}: a list of ${code('{ file | commit | endpoint, note }')}.`;
  return `- ${code('evidence')}: a list of ${code('{ repo, file | commit | endpoint, note }')}; ${code('repo')} is a tracked repository (${repos.map((repo) => code(repo.id)).join(', ')}), ${code('file')} a path from its root.`;
};

const plannedByLines = (bundle: Bundle) =>
  bundle.concepts.length ? [`- ${code('plannedBy')}: ${code('<concept>/<stage or feature>')} that planned an element now built (kept after promotion from a feature).`] : [];

const stageKeysLine = (bundle: Bundle) =>
  bundle.concepts.some((concept) => (concept.stages ?? []).length)
    ? [`- Stages of a concept (${code('concepts/<id>.yaml')}, list ${code('stages')}): ${code('id')}, ${code('name')}, ${code('features')}, optional ${code('summary')} and ${code('notes')} (Markdown, the documentation of the stage; it goes into the stage brief).`]
    : [];

const commonFields = (bundle: Bundle) => {
  const { when, unless } = bundle.conditions;
  return [
    '## Common fields (on an entity and on every object)',
    [
      `- ${code('state')}: built, planned or concept; ${code('state: built')} requires ${code('evidence')}.`,
      evidenceLine(bundle),
      ...plannedByLines(bundle),
      ...stageKeysLine(bundle),
      `- ${code(when)}: switch id; the object exists only when the switch is on.`,
      `- ${code(unless)}: switch id; the object disappears when the switch is on.`,
      `- ${code('aliases')}: a list of extra names of the entity (search in ${code('find')}, mentions).`,
    ].join('\n'),
  ];
};

const urlLines = (bundle: Bundle) => {
  const fields = urlFieldsOfBundle(bundle).map(({ kind, field }) => code(`${kind}.${field}`));
  return fields.length ? [`- A ${code('url')} field (${fields.join(', ')}) holds one absolute http or https URL, for example a link to a design frame; the app shows it as an icon on the cards of the entity. ${code('check')} reports any other value as ${code('url-invalid')}.`] : [];
};

const referenceRules = (bundle: Bundle) => {
  const aliases = (bundle.project.uses ?? []).map((use) => `${code(use.as)} (${use.path})`);
  return [
    '## References and addresses',
    [
      `- A ${code('ref')} field holds the id of an entity of the given kind; ${code('alias:id')} points to an entity of a project from ${code('uses')}${aliases.length ? `: ${aliases.join(', ')}` : ''}.`,
      `- A ${code('children')} field is a list of child ids, and a ${code('ref')} field with ${code('parent: true')} points to the parent (hierarchy). A map with ${code('keys')} has entity ids as its keys. A ${code('ref')} with ${code('item')} points to a list item in the entity from the sibling ${code('ref')} field; with ${code('separator')} the value is ${code('id.item')} in one text. ${code('by')} points to an entity by the value of its field instead of ${code('id')}, ${code('also')} lists allowed values that are not entities.`,
      ...urlLines(bundle),
      `- An ${code('embed')} field holds a whole entity of another kind; the index shows it under the address of that kind.`,
      `- Address in the index and the CLI: ${code('kind/id')}; list item ${code('kind/id#list.key')}; entity of a linked project ${code('alias:kind/id')}.`,
      ...(hasTargets(bundle) ? [`- Features, concepts and stages are targets too: ${code('@feature/<id>')} (the switch entity), ${code('@concept/<id>')}, ${code('@stage/<concept>/<stage>')}; a ${code('ref')} field points to them with ${code('kind: "@feature"')}, ${code('"@concept"')} or ${code('"@stage"')} (value ${code('<concept>/<stage>')}).`] : []),
      '- The key of a list item is the first required text field of the item, when the values look like ids and are unique (e.g. a column name). A list without a key adds no segment to the path; the item then shows its number (`#list.0`).',
    ].join('\n'),
  ];
};

const linkForms = (bundle: Bundle) =>
  [
    code('[[kind/id]]'),
    code('[[kind/id#list.key]]'),
    ...(hasTargets(bundle) ? [code('[[@feature/id]]'), code('[[@concept/id]]'), code('[[@stage/concept/stage]]')] : []),
  ].join(', ');

const proseRules = (bundle: Bundle, settings: IndexSettings) => {
  const mentions = settings.mentions
    ? `- Mentions: ids of entities of kinds ${settings.mentions.kinds.map(code).join(', ')}${settings.mentions.compoundOnly ? ' (compound ids only)' : ''} and their ${code('aliases')} found as whole words in texts go to the index as the ${code('mention')} relation.`
    : `- Mentions (unlinked ids in text) are off; ${code('index.mentions')} in ${code('project.yaml')} turns them on.`;
  return [
    '## Links in text',
    [
      `- A wikilink ${linkForms(bundle)} or ${code('[[kind/id|text]]')} in sections, free notes and ${code('text')} fields; inside code (backticks) it is not a link. ${code('check')} reports a link to a missing entity or item (${code('link-missing')}) and an unknown alias (${code('link-alias')}); a link without a kind works when the id is unambiguous.`,
      mentions,
    ].join('\n'),
  ];
};

const editingRules = () => [
  '## Editing',
  [
    `- Content: ${code('entities/')}, ${code('kinds/')}, ${code('project.yaml')}, ${code('switches.yaml')}, ${code('views/')}, ${code('exports/')}.`,
    `- Do not edit: ${code('INDEX.md')}, ${code('FORMAT.md')}, ${code('index/')} (generated) or ${code('ui/')} (interface state).`,
    `- After editing run ${code('requil check <dir>')}: it validates references and refreshes the index.`,
  ].join('\n'),
];

const kindList = (bundle: Bundle) => [
  '## Kind formats',
  sortedKinds(bundle)
    .map((kind) => `- ${code(kind.id)} ${kind.name}: ${code(kindFormatFile(kind.id))}`)
    .join('\n'),
];

export const buildFormatDoc = (bundle: Bundle, settings: IndexSettings) => {
  const parts = [
    `# Project format: ${bundle.project.name}`,
    `Generated by ${code('requil index')} and ${code('requil check')}. Do not edit by hand. Before editing an entity also read the format of its kind.`,
    ...fileRules(bundle),
    ...commonFields(bundle),
    ...referenceRules(bundle),
    ...proseRules(bundle, settings),
    ...editingRules(),
    ...kindList(bundle),
  ];
  return `${parts.join('\n\n')}\n`;
};
