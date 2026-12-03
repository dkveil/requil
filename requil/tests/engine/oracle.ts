import { readFileSync } from 'node:fs';

const ORACLE_NAMES = [
  'SYSTEMS',
  'OPEN_QUESTIONS',
  'escapeHtml',
  'plural',
  'enabledFeatures',
  'featureCost',
  'costLabel',
  'effectiveTables',
  'effectiveExternals',
  'externalId',
  'renderFeatures',
  'featureRow',
  'DECISIONS_GROUP',
  'decisionKey',
  'choiceRow',
  'decisionsFor',
  'openCountFor',
  'openBadge',
  'renderSummary',
  'openQuestionGroups',
  'renderOpenQuestions',
  'normalizeFeatures',
  'ensureChoices',
  'setFeature',
  'isOn',
  'laneOf',
  'everyNode',
  'featureImpact',
];

const STATE_START = 'const state = {';
const STATE_END = '\nlet pan = null;';

export type HtmlSink = { innerHTML: string; textContent: string };

export type Oracle = {
  state: { features: Record<string, boolean>; defaultsRev: number };
  init: () => void;
  [name: string]: unknown;
};

export type OracleFactory = (schema: unknown, saved: unknown) => Oracle;

const mainScript = (html: string): string => {
  const start = html.lastIndexOf('<script>');
  const end = html.lastIndexOf('</script>');
  if (start < 0 || end < start) throw new Error('oracle: main script not found');
  return html.slice(start + '<script>'.length, end);
};

export const readSchema = (html: string): unknown => {
  const match = /<script[^>]*id="schema"[^>]*>([\s\S]*?)<\/script>/.exec(html);
  if (!match?.[1]) throw new Error('oracle: schema script not found');
  return JSON.parse(match[1]);
};

const declarationRange = (script: string, name: string): [number, number] => {
  const match = new RegExp(`^const ${name} = `, 'm').exec(script);
  if (!match) throw new Error(`oracle: declaration ${name} not found`);
  const rest = script.slice(match.index + match[0].length);
  const next = /\n[A-Za-z]/.exec(rest);
  const end = next ? match.index + match[0].length + next.index : script.length;
  return [match.index, end];
};

export const createOracleFactory = (htmlPath: string): { factory: OracleFactory; schema: unknown } => {
  const html = readFileSync(htmlPath, 'utf8');
  const script = mainScript(html);
  const stateStart = script.indexOf(STATE_START);
  const stateEnd = script.indexOf(STATE_END);
  if (stateStart < 0 || stateEnd < stateStart) throw new Error('oracle: state block not found');
  const declarations = ORACLE_NAMES.map((name) => declarationRange(script, name))
    .sort((left, right) => left[0] - right[0])
    .map(([start, end]) => script.slice(start, end).trimEnd());
  const body = [
    "let detailsId = '';",
    script.slice(stateStart, stateEnd),
    ...declarations,
    `return { state, init: () => { ensureChoices(); normalizeFeatures(); }, ${ORACLE_NAMES.join(', ')} };`,
  ].join('\n');
  const build = new Function('schema', 'saved', 'featureList', 'summary', 'document', body);
  const factory: OracleFactory = (schema, saved) => {
    const featureList: HtmlSink = { innerHTML: '', textContent: '' };
    const summary: HtmlSink = { innerHTML: '', textContent: '' };
    const countSink: HtmlSink = { innerHTML: '', textContent: '' };
    const document = { getElementById: () => countSink };
    const oracle = build(schema, saved, featureList, summary, document) as Oracle;
    return Object.assign(oracle, { featureList, summary, countSink });
  };
  return { factory, schema: readSchema(html) };
};
