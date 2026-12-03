import { collectDetails } from './extract/details.mjs';
import { collectFlows } from './extract/flows.mjs';
import { collectMigration } from './extract/migration.mjs';
import { collectModel } from './extract/model.mjs';
import { collectNav } from './extract/nav.mjs';
import { collectSwitches } from './extract/switches.mjs';

export const SCOPES = ['switches', 'model', 'details', 'flows', 'migration', 'nav', 'overlaps'];

const describeError = (error) => ({ error: String(error?.message ?? error).split('\n')[0] });

const guarded = async (run) => {
  try {
    return await run();
  } catch (error) {
    return describeError(error);
  }
};

export const takeSnapshot = async (side, state, plan, want) => {
  const context = { side, state, plan, want };
  const snapshot = { meta: { state: state.name, saved: state.saved, side: side.label } };
  const overlaps = {};
  if (want.has('switches')) snapshot.switches = await guarded(() => collectSwitches(context));
  if (want.has('model') || want.has('overlaps')) {
    const result = await guarded(() => collectModel(context));
    if (result.model) snapshot.model = result.model;
    if (result.error) snapshot.model = result;
    Object.assign(overlaps, result.overlaps ?? {});
  }
  if (want.has('details')) snapshot.details = await guarded(() => collectDetails(context));
  if (want.has('flows') || want.has('overlaps')) {
    const result = await guarded(() => collectFlows(context));
    if (result.flows) snapshot.flows = result.flows;
    if (result.error) snapshot.flows = result;
    Object.assign(overlaps, result.overlaps ?? {});
  }
  if (want.has('migration')) snapshot.migration = await guarded(() => collectMigration(context));
  if (want.has('nav')) snapshot.nav = await guarded(() => collectNav(context));
  if (want.has('overlaps')) snapshot.overlaps = overlaps;
  return snapshot;
};

export const countOverlaps = (snapshot) =>
  Object.entries(snapshot.overlaps ?? {}).filter(([, pairs]) => pairs.length).map(([where, pairs]) => ({ where, pairs }));

const findMissing = (value, path, found) => {
  if (Array.isArray(value)) {
    value.forEach((item, index) => findMissing(item, `${path}[${index}]`, found));
    return found;
  }
  if (value === null || typeof value !== 'object') return found;
  if (typeof value.missing === 'string') found.push(`${path}: missing element ${value.missing}`);
  for (const [key, item] of Object.entries(value)) findMissing(item, `${path}.${key}`, found);
  return found;
};

export const collectErrors = (snapshot) => [
  ...SCOPES.filter((scope) => snapshot[scope]?.error).map((scope) => `${scope}: ${snapshot[scope].error}`),
  ...SCOPES.flatMap((scope) => findMissing(snapshot[scope], scope, [])),
];
