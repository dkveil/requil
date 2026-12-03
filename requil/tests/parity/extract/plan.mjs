import { SWEEP_SEED, createLcg, sampleOf } from '../random.mjs';

const PLAN_SEED_STEP = 7919;

export const ALL = Number.POSITIVE_INFINITY;

export const createPlan = (stateIndex, fixed) => ({
  fixed,
  random: createLcg(SWEEP_SEED + (stateIndex + 1) * PLAN_SEED_STEP),
  entries: {},
});

export const planned = async (plan, key, compute) => {
  if (!(key in plan.entries)) plan.entries[key] = await compute();
  return plan.entries[key];
};

export const sampleFor = (plan, items, { fixed, random }) => sampleOf(plan.random, items, plan.fixed ? fixed : random);

export const unique = (items) => [...new Set(items)];

export const exportPlan = (plan) => plan.entries;
