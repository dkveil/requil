import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from './args.mjs';
import { launchBrowser } from './browser.mjs';
import { diffSnapshots } from './diff.mjs';
import { createPlan, exportPlan } from './extract/plan.mjs';
import { localProjectDir, REFERENCE_HTML, REFERENCE_SNAPSHOT_DIR, skipWithoutLocalFixtures } from './paths.mjs';
import { isPassing, printSummary, writeReport } from './report.mjs';
import { createReferenceSide, createToolSide } from './sides.mjs';
import { collectErrors, countOverlaps, takeSnapshot } from './snapshot.mjs';
import { buildStates } from './states.mjs';
import { TOOL_PROJECT_ID } from './tool-driver.mjs';
import { startToolServer } from './tool-server.mjs';

const openComparedSide = async (browser, options) => {
  if (options.mode === 'self') return { side: await createReferenceSide(browser, 'reference-b', { inject: options.injectDiff }), close: async () => {} };
  if (options.mode === 'reference-only') return { side: null, close: async () => {} };
  const server = options.toolUrl ? null : await startToolServer();
  const url = options.toolUrl ?? server.url;
  console.log(`parity: tool at ${url}${server ? ` (registry ${server.registry})` : ''}`);
  try {
    return { side: await createToolSide(browser, 'tool', url), close: async () => server?.close() };
  } catch (error) {
    await server?.close();
    throw new Error(`tool unavailable (${url}): ${String(error.message).split('\n')[0]}`);
  }
};

const saveReferenceSnapshot = async (snapshot, plan) => {
  await mkdir(REFERENCE_SNAPSHOT_DIR, { recursive: true });
  const path = join(REFERENCE_SNAPSHOT_DIR, `${snapshot.meta.state}.json`);
  await writeFile(path, JSON.stringify({ ...snapshot, plan: exportPlan(plan) }));
  return path;
};

const runStates = async ({ reference, compared, states, options, want }) => {
  const result = { compared: 0, differences: [], harnessErrors: [], overlaps: [], written: [] };
  for (const [index, state] of states.entries()) {
    const started = Date.now();
    const plan = createPlan(index, state.fixed);
    const left = await takeSnapshot(reference, state, plan, want);
    result.harnessErrors.push(...collectErrors(left).map((error) => `${state.name} [${reference.label}] ${error}`));
    if (options.mode === 'reference-only') {
      result.written.push(await saveReferenceSnapshot(left, plan));
      result.overlaps.push(...countOverlaps(left).map((item) => ({ state: state.name, ...item })));
    }
    if (compared) {
      const right = await takeSnapshot(compared, state, plan, want);
      result.harnessErrors.push(...collectErrors(right).map((error) => `${state.name} [${compared.label}] ${error}`));
      const { differences, compared: count } = diffSnapshots(left, right, options);
      result.compared += count;
      result.differences.push(...differences.map((item) => ({ state: state.name, ...item })));
      result.overlaps.push(...countOverlaps(right).map((item) => ({ state: state.name, ...item })));
    }
    console.log(`parity: ${state.name} ready in ${((Date.now() - started) / 1000).toFixed(1)} s`);
  }
  return result;
};

const localFixtures = (options) => [REFERENCE_HTML, ...(options.mode === 'tool' && !options.toolUrl ? [localProjectDir(TOOL_PROJECT_ID)] : [])];

const main = async () => {
  const options = parseArgs(process.argv.slice(2));
  if (skipWithoutLocalFixtures(localFixtures(options))) return 0;
  const started = Date.now();
  const { browser, engine } = await launchBrowser({ headed: options.headed });
  const opened = [];
  try {
    const reference = await createReferenceSide(browser, 'reference');
    opened.push(reference);
    const { side: compared, close } = await openComparedSide(browser, options);
    if (compared) opened.push(compared);
    const schema = await reference.driver.readSchema();
    const allStates = buildStates(schema, options.stateCount);
    const states = options.stateFilter ? allStates.filter((state) => options.stateFilter.includes(state.name)) : allStates;
    const outcome = await runStates({ reference, compared, states, options, want: new Set(options.scopes) });
    await close();
    const result = {
      mode: options.mode,
      engine,
      scopes: options.scopes,
      states: states.map((state) => state.name),
      sides: opened.map((side) => ({ label: side.label, errors: side.errors })),
      overlapSide: compared ? compared.label : reference.label,
      durationMs: Date.now() - started,
      ...outcome,
    };
    printSummary(result);
    if (outcome.written.length) console.log(`parity: snapshots written to ${REFERENCE_SNAPSHOT_DIR}: ${outcome.written.length}`);
    console.log(`parity: report ${await writeReport(result)}`);
    return isPassing(result) ? 0 : 1;
  } finally {
    await browser.close();
  }
};

main().then((code) => {
  process.exitCode = code;
}, (error) => {
  console.error(`parity: ${error.message}`);
  process.exitCode = 1;
});
