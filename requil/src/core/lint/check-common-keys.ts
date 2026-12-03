import { COMMON_STATES, type CommonState } from '@core/model';
import { isRecord } from '@core/data';
import { joinPath, report, type LintContext } from './lint-context';

const STATE_KEY = 'state';
const EVIDENCE_KEY = 'evidence';
const ALIASES_KEY = 'aliases';
const BUILT_STATE: CommonState = 'built';
const EVIDENCE_KEYS = new Set(['file', 'commit', 'endpoint', 'note']);
const EVIDENCE_TARGET_KEYS = ['file', 'commit', 'endpoint'];

export const commonKeys = (context: LintContext) => [STATE_KEY, EVIDENCE_KEY, ALIASES_KEY, context.conditions.when, context.conditions.unless];

const isCommonState = (value: unknown): value is CommonState => COMMON_STATES.some((state) => state === value);

const checkEvidence = (context: LintContext, value: unknown, path: string) => {
  if (!Array.isArray(value)) {
    report(context, 'error', 'evidence-type', path, 'evidence must be a list of { file | commit | endpoint, note } entries.');
    return;
  }
  value.forEach((item, index) => {
    const itemPath = joinPath(path, index);
    if (!isRecord(item)) {
      report(context, 'error', 'evidence-type', itemPath, 'an evidence entry must be an object.');
      return;
    }
    for (const [key, entry] of Object.entries(item)) {
      if (!EVIDENCE_KEYS.has(key)) report(context, 'warning', 'evidence-key', joinPath(itemPath, key), 'unknown key of an evidence entry.');
      else if (typeof entry !== 'string') report(context, 'error', 'evidence-type', joinPath(itemPath, key), 'expected text.');
    }
    if (!EVIDENCE_TARGET_KEYS.some((key) => key in item)) report(context, 'warning', 'evidence-empty', itemPath, 'evidence entry without file, commit or endpoint.');
  });
};

const checkAliases = (context: LintContext, value: unknown, path: string) => {
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) return;
  report(context, 'error', 'aliases-type', path, 'aliases must be a list of texts.');
};

const checkCondition = (context: LintContext, value: unknown, path: string) => {
  if (typeof value !== 'string' || !value) {
    report(context, 'error', 'condition-type', path, 'the condition must point to a switch id.');
    return;
  }
  if (context.switchIds && !context.switchIds.has(value)) {
    report(context, 'error', 'condition-unknown', path, `unknown switch “${value}”.`);
  }
};

export const checkCommonKeys = (context: LintContext, data: Record<string, unknown>, path: string) => {
  if (STATE_KEY in data) {
    const state = data[STATE_KEY];
    if (!isCommonState(state)) report(context, 'error', 'state-value', joinPath(path, STATE_KEY), `state must be one of: ${COMMON_STATES.join(', ')}.`);
    if (state === BUILT_STATE && !(EVIDENCE_KEY in data)) report(context, 'warning', 'state-without-evidence', path, 'state: built without evidence.');
  }
  if (ALIASES_KEY in data) checkAliases(context, data[ALIASES_KEY], joinPath(path, ALIASES_KEY));
  if (EVIDENCE_KEY in data) checkEvidence(context, data[EVIDENCE_KEY], joinPath(path, EVIDENCE_KEY));
  for (const key of [context.conditions.when, context.conditions.unless]) {
    if (key in data) checkCondition(context, data[key], joinPath(path, key));
  }
};
