import { readDiagram, readIndex, settle } from './page-helpers.mjs';

const SUBTREE = ['browse', 'search', 'details', 'checkout'];

export const referenceChecks = async (page, total) => {
  const index = await readIndex(page);
  const checks = [
    { label: 'reference: no eye buttons and no layer rows', ok: index.eyes === 0 && index.rows === 0, detail: `${index.eyes} eyes, ${index.rows} rows` },
    { label: 'reference: legend stays in the list, no legend island', ok: index.legendInList > 0 && !index.legendIsland, detail: JSON.stringify(index) },
    { label: 'reference: the auto mode is offered', ok: index.modes.includes('auto'), detail: index.modes.join(',') },
  ];
  await page.click('#bp-flow-index [data-focus="browse"]');
  await settle(page);
  const filtered = await readDiagram(page);
  const isFiltered = filtered.nodes.length === SUBTREE.length && SUBTREE.every((id) => filtered.nodes.includes(id));
  checks.push({ label: 'reference: a click filters the diagram to the subtree', ok: isFiltered, detail: filtered.nodes.join(',') });
  checks.push({ label: 'reference: nothing is dimmed', ok: filtered.dimmed === 0, detail: `${filtered.dimmed} dimmed` });
  await page.click('#bp-flow-index [data-focus=""]');
  await settle(page);
  const restored = await readDiagram(page);
  checks.push({ label: 'reference: "all" restores every node', ok: restored.nodes.length === total, detail: `${restored.nodes.length}/${total}` });
  return checks;
};
