import { UI_RULE_MESSAGE, UI_RULE_RUNS_KEY } from './minimal-project.mjs';

const readFindings = () => [...document.querySelectorAll('#bp-findings li b')].map((item) => item.textContent ?? '');

export const checkPluginRulesInUi = async (page, errors) => {
  const before = errors.length;
  await page.click('.bp-project-switch');
  await page.click('[data-bp-action="findings"]');
  await page.waitForSelector('#bp-findings');
  const findings = await page.evaluate(readFindings);
  const runs = await page.evaluate((key) => globalThis[key] ?? 0, UI_RULE_RUNS_KEY);
  await page.keyboard.press('Escape');
  const shown = findings.filter((text) => text === UI_RULE_MESSAGE).length;
  const problems = [...(shown === 1 ? [] : [`znaleziska reguły w panelu: ${shown}`]), ...(runs === 1 ? [] : [`reguła uruchomiona ${runs} razy`]), ...errors.slice(before)];
  console.log(`${problems.length ? 'BŁĄD' : 'OK  '} reguła pluginu w panelu znalezisk: ${shown} wpis, ${runs} uruchomienie, ${findings.length} znalezisk${problems.length ? `; ${problems.join('; ')}` : ''}`);
  return problems.length ? 1 : 0;
};
