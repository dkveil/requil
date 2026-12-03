import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';

import { depthFirstEntities } from '@core/impact';
import type { Bundle } from '@core/model';
import { createSwitchEngine, type SwitchEngine, type SwitchState } from '@core/switches';

import { createOracleFactory, type HtmlSink, type Oracle, type OracleFactory } from './oracle';
import { parseOpenQuestionsHtml, parsePanelHtml, parseSummaryHtml } from './oracle-html';
import {
  engineExternals,
  engineImpact,
  engineOpenQuestions,
  enginePanel,
  engineSummary,
  engineTables,
  oracleExternals,
  oracleImpact,
  oracleTables,
  stableJson,
} from './normalize';
import { buildPatternBundle } from './pattern-bundle';

type Json = Record<string, unknown>;

const RANDOM_CASES = 48;
const SET_STEPS = 12;
const SAVED_REVISIONS = [99, 0];
const MAX_REPORTED = 25;
const LCG_MULTIPLIER = 1103515245;
const LCG_INCREMENT = 12345;
const LCG_MODULUS = 2147483648;
const MISSING_SHARE = 0.25;

const createRandom = (seed: number) => {
  let current = seed;
  return () => {
    current = (current * LCG_MULTIPLIER + LCG_INCREMENT) % LCG_MODULUS;
    return current / LCG_MODULUS;
  };
};

type Report = { comparisons: number; differences: string[] };

const createReport = (): Report => ({ comparisons: 0, differences: [] });

const check = (report: Report, label: string, expected: unknown, actual: unknown) => {
  report.comparisons += 1;
  const left = stableJson(expected);
  const right = stableJson(actual);
  if (left !== right) report.differences.push(`${label}\n  wzorzec: ${left.slice(0, 600)}\n  silnik:  ${right.slice(0, 600)}`);
};

const collectObjects = (value: unknown, found: Json[] = []): Json[] => {
  if (Array.isArray(value)) value.forEach((item) => collectObjects(item, found));
  else if (value && typeof value === 'object') {
    found.push(value as Json);
    Object.values(value).forEach((item) => collectObjects(item, found));
  }
  return found;
};

type Fn = (...args: unknown[]) => unknown;

const call = (oracle: Oracle, name: string, ...args: unknown[]): unknown => (oracle[name] as Fn)(...args);

const sink = (oracle: Oracle, name: string): HtmlSink => oracle[name] as HtmlSink;

type Suite = { name: string; schema: Json; bundle: Bundle; engine: SwitchEngine; factory: OracleFactory; report: Report };

const compareDerived = (suite: Suite, oracle: Oracle, state: SwitchState, label: string) => {
  const { engine, report, schema } = suite;
  const features = schema.features as Json[];
  check(report, `${label}: tabele efektywne`, oracleTables(call(oracle, 'effectiveTables') as Json[]), engineTables(engine.effective(state, 'table')));
  check(report, `${label}: aplikacje zewnętrzne`, oracleExternals(call(oracle, 'effectiveExternals') as Json[]), engineExternals(engine.effective(state, 'external')));
  call(oracle, 'renderFeatures');
  check(report, `${label}: panel`, parsePanelHtml(sink(oracle, 'featureList').innerHTML), enginePanel(engine.panel(state)));
  check(report, `${label}: podsumowanie`, parseSummaryHtml(sink(oracle, 'summary').innerHTML), engineSummary(engine, state));
  check(report, `${label}: licznik włączonych`, sink(oracle, 'countSink').textContent, engine.panel(state).enabledCount ? String(engine.panel(state).enabledCount) : '');
  const panel: HtmlSink = { innerHTML: '', textContent: '' };
  call(oracle, 'renderOpenQuestions', panel);
  check(report, `${label}: sprawy otwarte`, parseOpenQuestionsHtml(panel.innerHTML), engineOpenQuestions(engine));
  for (const feature of features) {
    const id = String(feature.id);
    const cost = call(oracle, 'featureCost', feature) as Json;
    const counts = engine.cost(id).counts;
    check(report, `${label}: koszt ${id}`, [cost.tables, cost.fields, cost.removed], [counts['new-tables'], counts['new-columns'], counts['removed-columns']]);
    check(report, `${label}: etykieta kosztu ${id}`, call(oracle, 'costLabel', cost), engine.cost(id).label);
    check(report, `${label}: sprawy otwarte ${id}`, call(oracle, 'openCountFor', feature), engine.openCount(id));
    check(report, `${label}: decyzje ${id}`, (call(oracle, 'decisionsFor', feature) as Json[]).map((item) => item.id), engine.decisionsFor(id).map((item) => item.id));
    check(report, `${label}: wpływ ${id}`, oracleImpact(call(oracle, 'featureImpact', feature) as Record<string, Json[]>), engineImpact(engine.impact(id)));
  }
  const objects = collectObjects(schema.tree);
  check(report, `${label}: isOn`, objects.map((item) => call(oracle, 'isOn', item)), objects.map((item) => engine.isOn(state, item)));
  const steps = suite.bundle.entities.step ?? [];
  const nodes = new Map(objects.filter((item) => typeof item.id === 'string').map((item) => [item.id, item]));
  check(report, `${label}: isOn bytów`, steps.map((step) => call(oracle, 'isOn', nodes.get(step.id))), steps.map((step) => engine.isOn(state, step)));
};

const runCase = (suite: Suite, label: string, saved: Json | null, random: () => number) => {
  const { engine, factory, report, schema } = suite;
  const features = schema.features as Json[];
  for (const rev of SAVED_REVISIONS) {
    const oracle = factory(schema, saved ? { features: saved, defaultsRev: rev } : { defaultsRev: rev });
    oracle.init();
    let state = engine.restore(saved ? { switches: saved as Record<string, boolean>, defaultsRev: rev } : { defaultsRev: rev });
    const caseLabel = `${label} (defaultsRev ${rev})`;
    check(report, `${caseLabel}: restore`, oracle.state.features, state.values);
    check(report, `${caseLabel}: defaultsRev`, oracle.state.defaultsRev, state.defaultsRev);
    compareDerived(suite, oracle, state, caseLabel);
    for (let step = 0; step < SET_STEPS; step += 1) {
      const feature = features[Math.floor(random() * features.length)];
      const on = random() < 0.5;
      const id = String(feature?.id);
      call(oracle, 'setFeature', id, on);
      state = engine.set(state, id, on);
      check(report, `${caseLabel}: set ${step} ${id}=${on}`, oracle.state.features, state.values);
    }
    compareDerived(suite, oracle, state, `${caseLabel} po set`);
  }
};

const runSuite = (suite: Suite) => {
  const { schema, report, bundle } = suite;
  const features = schema.features as Json[];
  check(report, 'konfiguracja: brak błędów', [], suite.engine.findings);
  check(report, 'konfiguracja: silnik aktywny', true, suite.engine.enabled);
  const oracle = suite.factory(schema, {});
  check(report, 'kolejność everyNode', (call(oracle, 'everyNode') as Json[]).map((node) => node.id), depthFirstEntities(bundle, 'step').map((step) => step.id));
  const random = createRandom(1);
  runCase(suite, 'domyślny', null, random);
  runCase(suite, 'wszystko wyłączone', Object.fromEntries(features.map((feature) => [feature.id, false])), random);
  runCase(suite, 'wszystko włączone', Object.fromEntries(features.map((feature) => [feature.id, true])), random);
  for (let index = 0; index < RANDOM_CASES; index += 1) {
    const saved: Json = {};
    for (const feature of features) {
      if (random() < MISSING_SHARE) continue;
      saved[String(feature.id)] = random() < 0.5;
    }
    runCase(suite, `losowy ${index}`, saved, random);
  }
};

const checkNonTrivial = (suite: Suite) => {
  const { schema, report, engine } = suite;
  const oracle = suite.factory(schema, {});
  oracle.init();
  call(oracle, 'renderFeatures');
  const panel: HtmlSink = { innerHTML: '', textContent: '' };
  call(oracle, 'renderOpenQuestions', panel);
  const features = schema.features as Json[];
  const impactLines = features.reduce((sum, feature) => {
    const impact = call(oracle, 'featureImpact', feature) as Record<string, unknown[]>;
    return sum + Object.values(impact).reduce((inner, lines) => inner + lines.length, 0);
  }, 0);
  const sizes = {
    panelGroups: parsePanelHtml(sink(oracle, 'featureList').innerHTML).length,
    openGroups: parseOpenQuestionsHtml(panel.innerHTML).groups.length,
    openFoundation: parseOpenQuestionsHtml(panel.innerHTML).foundation.length,
    tables: (call(oracle, 'effectiveTables') as unknown[]).length,
    externals: (call(oracle, 'effectiveExternals') as unknown[]).length,
  };
  console.log(`[${suite.name}] rozmiary wzorca: ${JSON.stringify({ ...sizes, impactLines })}`);
  const isTrivial = Object.values(sizes).some((size) => !size) || impactLines <= features.length;
  if (isTrivial) report.differences.push('wzorzec zwrócił puste dane: parser albo wycinanie nie działa');
  report.comparisons += 1;
  if (!engine.enabled) report.differences.push('silnik nieaktywny');
};

const MUTATIONS: [string, (config: Json) => void][] = [
  ['kolejność grup wpływu', (config) => ((config.impact as Json).groups as Json[]).reverse()],
  ['wariant szablonu', (config) => ((((config.impact as Json).scans as Json[])[0] as Json).rules as Json[]).forEach((rule) => Array.isArray(rule.when) && rule.when.reverse())],
  ['forma liczby mnogiej', (config) => (((config.cost as Json).counters as Json[])[0] as Json).forms = ['a', 'b', 'c']],
  ['kolejność nakładek', (config) => (config.overlays as Json[]).reverse()],
  ['stempel pochodzenia', (config) => (((config.overlays as Json[])[0] as Json).stamp = [])],
];

const runMutationSelfTest = (patternSchema: Json, systems: Record<string, Json>, switchesConfig: unknown, factory: OracleFactory): string[] =>
  MUTATIONS.flatMap(([name, mutate]) => {
    const config = structuredClone(switchesConfig) as Json;
    mutate(config);
    const bundle = buildPatternBundle(patternSchema, systems, config);
    const suite: Suite = { name, schema: patternSchema, bundle, engine: createSwitchEngine(bundle), factory, report: createReport() };
    runCase(suite, 'mutacja', null, createRandom(7));
    console.log(`[mutacja: ${name}] wykrytych różnic: ${suite.report.differences.length}`);
    return suite.report.differences.length ? [] : [`mutacja niewykryta: ${name}`];
  });

const printReport = (name: string, report: Report) => {
  console.log(`[${name}] porównań: ${report.comparisons}, różnic: ${report.differences.length}`);
  for (const difference of report.differences.slice(0, MAX_REPORTED)) console.log(difference);
};

const loadRealBundle = async (projectDir: string): Promise<Bundle | null> => {
  if (!existsSync(resolve(projectDir, 'entities'))) return null;
  try {
    const projectFs = await import('@server/project-fs');
    return projectFs.loadProject(projectDir);
  } catch (error) {
    console.log(`[projekt] pominięty: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
};

export const main = async (): Promise<number> => {
  const toolRoot = process.cwd();
  const bundleRoot = resolve(toolRoot, '..');
  const projectDir = resolve(bundleRoot, 'projects/reference-project');
  const { factory, schema } = createOracleFactory(resolve(bundleRoot, 'reference/reference-project/db-playground.html'));
  const patternSchema = schema as Json;
  const systems = factory(patternSchema, {}).SYSTEMS as Record<string, Json>;
  const switchesConfig: unknown = parse(readFileSync(resolve(projectDir, 'switches.yaml'), 'utf8'));
  const patternBundle = buildPatternBundle(patternSchema, systems, switchesConfig);
  const suites: Suite[] = [
    { name: 'wzorzec', schema: patternSchema, bundle: patternBundle, engine: createSwitchEngine(patternBundle), factory, report: createReport() },
  ];
  const realBundle = await loadRealBundle(projectDir);
  if (realBundle) {
    suites.push({ name: 'projekt', schema: patternSchema, bundle: realBundle, engine: createSwitchEngine(realBundle), factory, report: createReport() });
  } else {
    console.log('[projekt] pominięty: brak wczytanego projektu reference-project');
  }
  for (const suite of suites) {
    checkNonTrivial(suite);
    runSuite(suite);
    printReport(suite.name, suite.report);
  }
  const undetected = runMutationSelfTest(patternSchema, systems, switchesConfig, factory);
  undetected.forEach((line) => console.log(line));
  const comparisons = suites.reduce((sum, suite) => sum + suite.report.comparisons, 0);
  const differences = suites.reduce((sum, suite) => sum + suite.report.differences.length, 0) + undetected.length;
  console.log(`Razem porównań: ${comparisons}, różnic: ${differences}`);
  return differences ? 1 : 0;
};
