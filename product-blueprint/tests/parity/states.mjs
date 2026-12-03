import { SWEEP_SEED, createLcg, pickOne, sampleOf } from './random.mjs';

const EXTRAS_SEED = 17;
const DEFAULTS_REV_SKIP_ALL = 99;
const CARD_MODES = ['auto', 'compact', 'full'];
const MIGRATION_FILTERS = ['all', 'migrate', 'partial', 'skip'];
const GRID_PX = 20;
const MOVED_TABLES = 2;
const MAX_POSITION_PX = 2400;
const DEFAULT_RANDOM_STATES = 20;
const FIXED_STATE_COUNT = 3;

export const DEFAULT_STATE_COUNT = FIXED_STATE_COUNT + DEFAULT_RANDOM_STATES;

const sweepFeatures = (schema, run, random) => {
  const features = {};
  for (const feature of schema.features) {
    if (!feature.choice) features[feature.id] = run === 0 ? false : run === 1 ? true : random() < 0.5;
  }
  for (const choice of Object.keys(schema.choices || {})) {
    const options = schema.features.filter((feature) => feature.choice === choice);
    const pick = options[Math.floor(random() * options.length)];
    for (const option of options) features[option.id] = option === pick;
  }
  return features;
};

const indexAnchors = (schema) => {
  const anchors = [];
  const seen = new Set();
  const walk = (node) => {
    if (seen.has(node.id)) return;
    seen.add(node.id);
    if (node.index && node.anchor && !anchors.includes(node.anchor)) anchors.push(node.anchor);
    for (const kid of node.kids || []) walk(kid);
  };
  for (const root of schema.tree || []) walk(root);
  return anchors;
};

const groupsOf = (schema) => [...new Set(schema.features.map((feature) => feature.group))];

const snapPx = (value) => Math.round(value / GRID_PX) * GRID_PX;

const randomPositions = (schema, random) => {
  if (random() >= 0.3) return {};
  const tables = sampleOf(random, schema.tables.map((table) => table.id), MOVED_TABLES);
  return Object.fromEntries(tables.map((id) => [id, { x: snapPx(random() * MAX_POSITION_PX), y: snapPx(random() * MAX_POSITION_PX) }]));
};

const fixedSaved = (schema, features) => ({
  defaultsRev: DEFAULTS_REV_SKIP_ALL,
  features,
  tab: 'model',
  cardMode: 'auto',
  focus: '',
  showScreens: true,
  indexOpen: true,
  panelOpen: false,
  openGroups: groupsOf(schema),
  positions: {},
  migrationFilter: 'all',
});

const randomSaved = (schema, features, random) => ({
  defaultsRev: DEFAULTS_REV_SKIP_ALL,
  features,
  tab: pickOne(random, ['model', 'flows', 'migration']),
  cardMode: pickOne(random, CARD_MODES),
  focus: random() < 0.3 ? pickOne(random, indexAnchors(schema)) : '',
  showScreens: random() < 0.75,
  indexOpen: true,
  panelOpen: random() < 0.5,
  openGroups: groupsOf(schema).filter(() => random() < 0.5),
  positions: randomPositions(schema, random),
  migrationFilter: pickOne(random, MIGRATION_FILTERS),
});

export const buildStates = (schema, total = DEFAULT_STATE_COUNT) => {
  const featureRandom = createLcg(SWEEP_SEED);
  const extrasRandom = createLcg(EXTRAS_SEED);
  const states = [{ name: 'default', fixed: true, saved: {} }];
  states.push({ name: 'all-off', fixed: true, saved: fixedSaved(schema, sweepFeatures(schema, 0, featureRandom)) });
  states.push({ name: 'all-on', fixed: true, saved: fixedSaved(schema, sweepFeatures(schema, 1, featureRandom)) });
  for (let run = 2; states.length < total; run += 1) {
    const features = sweepFeatures(schema, run, featureRandom);
    states.push({ name: `random-${String(run - 1).padStart(2, '0')}`, fixed: false, saved: randomSaved(schema, features, extrasRandom) });
  }
  return states.slice(0, total);
};
