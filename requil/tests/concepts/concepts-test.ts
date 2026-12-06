import { areaCoreChecks } from './checks-area-core';
import { builtChecks } from './checks-built';
import { stageNotesChecks } from './checks-stage-notes';
import { areaServerChecks } from './checks-area-server';
import { areaStageChecks } from './checks-area-stage';
import { coreChecks } from './checks-core';
import { highlightChecks } from './checks-highlight';
import { mapPanelChecks } from './checks-map-panel';
import { planCoreChecks } from './checks-plan-core';
import { serverChecks } from './checks-server';
import { stageCoreChecks } from './checks-stages-core';
import { stageServerChecks } from './checks-stages-server';

export const main = async () => {
  const checks = [...(await coreChecks()), ...(await serverChecks()), ...(await stageCoreChecks()), ...(await stageServerChecks()), ...(await areaCoreChecks()), ...(await areaServerChecks()), ...(await planCoreChecks()), ...(await areaStageChecks()), ...(await builtChecks()), ...(await stageNotesChecks()), ...(await mapPanelChecks()), ...(await highlightChecks())];
  for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
  const failed = checks.filter((check) => !check.ok).length;
  console.log(`RESULT: ${checks.length - failed}/${checks.length}`);
  return failed ? 1 : 0;
};
