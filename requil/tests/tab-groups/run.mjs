import { launchBrowser, openPage } from '../support/browser.mjs';
import { apiChecks } from './api-checks.mjs';
import { check } from './page-helpers.mjs';
import { projectMenuChecks, themeLinkChecks, zoomBarChecks } from './menu-checks.mjs';
import { startTabGroupsServer } from './tab-groups-server.mjs';
import { groupEditChecks, groupListChecks, moveToNewGroupChecks, paletteChecks, plainTabsChecks } from './tabs-checks.mjs';

const run = async () => {
  const server = await startTabGroupsServer();
  const { browser } = await launchBrowser();
  try {
    const { page, errors } = await openPage(browser);
    const checks = [
      ...(await plainTabsChecks(page, server.url)),
      ...(await moveToNewGroupChecks(page, server.url, server.projects)),
      ...(await groupListChecks(page, server.url)),
      ...(await paletteChecks(page)),
      ...(await groupEditChecks(page, server.projects)),
      ...(await zoomBarChecks(page, server.url)),
      ...(await projectMenuChecks(page, server.url)),
      ...(await themeLinkChecks(page, server.url)),
    ];
    const pageErrors = [...errors];
    checks.push(...(await apiChecks(server.url, server.projects)));
    checks.push(check('no console errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | ')));
    for (const item of checks) console.log(`${item.ok ? 'OK  ' : 'FAIL'} ${item.label}${item.ok || !item.detail ? '' : ` (${item.detail})`}`);
    const failed = checks.filter((item) => !item.ok).length;
    console.log(`RESULT: ${checks.length - failed}/${checks.length}`);
    return failed ? 1 : 0;
  } finally {
    await browser.close();
    await server.close();
  }
};

run().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
